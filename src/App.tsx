import { useEffect, useRef, useState } from 'react';
import { BOARD_TYPES, boardNoun } from './types';
import type { AiResponse, BoardType, ChatMessage, PlacedComponent } from './types';
import { getDef } from './data/catalog';
import { findFreeSpot, layoutTypes } from './lib/layout';
import { checkDesign } from './lib/rules';
import { AiPanel } from './components/AiPanel';
import { BoardCanvas } from './components/BoardCanvas';
import { Icon } from './components/Icon';
import { Inspector } from './components/Inspector';
import { Palette } from './components/Palette';

const STORAGE_KEY = 'circuitforge:v1';

let idCounter = 0;
function nextId(prefix = 'p'): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface SavedState {
  boardType: BoardType;
  title: string;
  placed: PlacedComponent[];
}

function loadSaved(): SavedState {
  const fallback: SavedState = {
    boardType: 'motherboard',
    title: 'Untitled Motherboard',
    placed: [],
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const data = JSON.parse(raw) as Partial<SavedState>;
    const boardType: BoardType = BOARD_TYPES.some((b) => b.id === data.boardType)
      ? (data.boardType as BoardType)
      : 'motherboard';
    const placed: PlacedComponent[] = Array.isArray(data.placed)
      ? data.placed
          .filter(
            (p): p is PlacedComponent =>
              Boolean(p) &&
              typeof p.type === 'string' &&
              Boolean(getDef(p.type)) &&
              typeof p.x === 'number' &&
              typeof p.y === 'number' &&
              Number.isFinite(p.x) &&
              Number.isFinite(p.y),
          )
          .map((p) => ({
            uid: typeof p.uid === 'string' && p.uid ? p.uid : nextId(),
            type: p.type,
            x: p.x,
            y: p.y,
          }))
      : [];
    return {
      boardType,
      title: typeof data.title === 'string' && data.title.trim() ? data.title : `Untitled ${boardNoun(boardType)}`,
      placed,
    };
  } catch {
    return fallback;
  }
}

const SUGGESTIONS: Record<BoardType, string[]> = {
  motherboard: [
    'Build a gaming motherboard',
    'Build a creator workstation motherboard',
    'Build a budget office PC',
    'What does the VRM do?',
  ],
  controller: [
    'Build a robot controller',
    'Build a smart home relay controller',
    'Build a plant watering controller',
    'What does a relay do?',
  ],
  gadget: [
    'Build a camera gadget with a touchscreen',
    'Build a pocket gadget with GPS',
    'Build a doorbell camera gadget',
    'What does an OLED display do?',
  ],
};

const GREETING: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  text: 'Hi! I am your build assistant. Tell me what you want to make, for example a gaming motherboard or a robot controller. I will place the parts on the board and explain what each one does.',
};

export default function App() {
  const [initial] = useState(loadSaved);
  const [boardType, setBoardType] = useState<BoardType>(initial.boardType);
  const [title, setTitle] = useState<string>(initial.title);
  const [placed, setPlaced] = useState<PlacedComponent[]>(initial.placed);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [thinking, setThinking] = useState(false);
  const [serverAi, setServerAi] = useState<{ engine: 'openai' | 'local'; model: string } | null>(null);
  const placedRef = useRef(placed);
  placedRef.current = placed;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ boardType, title, placed }));
    } catch {
      /* storage can be full or blocked; the app still works */
    }
  }, [boardType, title, placed]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/ai')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && (data.engine === 'openai' || data.engine === 'local')) {
          setServerAi({ engine: data.engine, model: String(data.model || '') });
        }
      })
      .catch(() => {
        /* the badge falls back to the built-in label */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (!selectedUid) return;
      event.preventDefault();
      setPlaced((prev) => prev.filter((p) => p.uid !== selectedUid));
      setSelectedUid(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUid]);

  function changeBoard(next: BoardType) {
    if (next === boardType) return;
    if (
      placed.length > 0 &&
      !window.confirm(`Switching to ${boardNoun(next)} clears the current board. Continue?`)
    ) {
      return;
    }
    setBoardType(next);
    setPlaced([]);
    setTitle(`Untitled ${boardNoun(next)}`);
    setSelectedUid(null);
    setPreviewType(null);
  }

  function clearBoard() {
    if (placed.length === 0) return;
    if (!window.confirm('Clear all parts from the board?')) return;
    setPlaced([]);
    setSelectedUid(null);
    setPreviewType(null);
  }

  function addPart(type: string, x: number, y: number) {
    const def = getDef(type);
    if (!def || !def.boards.includes(boardType)) return;
    const uid = nextId();
    setPlaced((prev) => [...prev, { uid, type, x, y }]);
    setSelectedUid(uid);
    setPreviewType(null);
  }

  function addPartAtFreeSpot(type: string) {
    const def = getDef(type);
    if (!def) return;
    if (!def.boards.includes(boardType)) return;
    const pos = findFreeSpot(placedRef.current, def.w, def.h);
    addPart(type, pos.x, pos.y);
  }

  function movePart(uid: string, x: number, y: number) {
    setPlaced((prev) => prev.map((p) => (p.uid === uid ? { ...p, x, y } : p)));
  }

  function removePart(uid: string) {
    setPlaced((prev) => prev.filter((p) => p.uid !== uid));
    setSelectedUid((cur) => (cur === uid ? null : cur));
  }

  function selectPart(uid: string | null) {
    setSelectedUid(uid);
    if (uid) setPreviewType(null);
  }

  function exportDesign() {
    const payload = {
      app: 'CircuitForge',
      title,
      boardType,
      exportedAt: new Date().toISOString(),
      parts: placed.map((p) => {
        const d = getDef(p.type);
        return {
          type: p.type,
          name: d?.name ?? p.type,
          role: d?.role ?? '',
          function: d?.function ?? '',
          specs: d?.specs ?? [],
          x: p.x,
          y: p.y,
        };
      }),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'circuitforge-board'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;
    setMessages((prev) => [...prev, { id: nextId('m'), role: 'user', text: trimmed }]);
    setThinking(true);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          boardType,
          title,
          placed: placed.map((p) => ({ type: p.type, x: p.x, y: p.y })),
        }),
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      const data = (await res.json()) as AiResponse;

      let applied: PlacedComponent[] = [];
      if (data.plan && Array.isArray(data.plan.components) && data.plan.components.length > 0) {
        const planBoard: BoardType = BOARD_TYPES.some((b) => b.id === data.plan!.boardType)
          ? data.plan!.boardType
          : boardType;
        const valid = data.plan.components.filter((t) => {
          const d = getDef(t);
          return Boolean(d) && d!.boards.includes(planBoard);
        });
        applied = layoutTypes(valid).map((item) => ({
          uid: nextId(),
          type: item.type,
          x: item.x,
          y: item.y,
        }));
        if (applied.length > 0) {
          setBoardType(planBoard);
          setTitle(data.plan.title || `Untitled ${boardNoun(planBoard)}`);
          setPlaced(applied);
          setSelectedUid(null);
          setPreviewType(null);
        }
      }

      if (data.engine) setServerAi({ engine: data.engine, model: data.engine === 'openai' ? 'hosted model' : 'Built-in builder' });

      setMessages((prev) => [
        ...prev,
        {
          id: nextId('m'),
          role: 'assistant',
          text: data.reply || 'I could not create an answer. Please try again.',
          notes: data.plan?.notes?.length ? data.plan.notes : undefined,
        },
      ]);

      if (data.focus) {
        const pool = applied.length > 0 ? applied : placedRef.current;
        const target = pool.find((p) => p.type === data.focus);
        if (target) {
          setSelectedUid(target.uid);
          setPreviewType(null);
        } else if (getDef(data.focus)) {
          setSelectedUid(null);
          setPreviewType(data.focus);
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId('m'),
          role: 'assistant',
          error: true,
          text: 'I could not reach the build service. Check your connection and try again.',
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  const checks = checkDesign(boardType, placed.map((p) => p.type));
  const engineLabel =
    serverAi?.engine === 'openai' ? `OpenAI · ${serverAi.model}` : 'Built-in AI';
  const engineTitle =
    serverAi?.engine === 'openai'
      ? 'Connected to a hosted AI model.'
      : 'The built-in builder works without any key. Add OPENAI_API_KEY to the project secrets to use a hosted AI model.';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="cpu" size={22} />
          </span>
          <span className="brand-text">
            <strong>CircuitForge</strong>
            <small>Drag-and-drop hardware builder</small>
          </span>
        </div>

        <div className="segmented" role="tablist" aria-label="Board type">
          {BOARD_TYPES.map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={boardType === b.id}
              className={boardType === b.id ? 'is-active' : ''}
              onClick={() => changeBoard(b.id)}
              title={b.blurb}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost" onClick={clearBoard} disabled={placed.length === 0}>
            Clear
          </button>
          <button type="button" className="btn btn-primary" onClick={exportDesign}>
            <Icon name="download" size={15} />
            Export
          </button>
        </div>
      </header>

      <main className="workspace">
        <Palette boardType={boardType} query={query} onQueryChange={setQuery} onAdd={addPartAtFreeSpot} />

        <section className="stage-col" aria-label="Board workspace">
          <div className="stage-toolbar">
            <div className="board-id">
              <span className="rev">BOARD</span>
              <input
                className="board-title"
                value={title}
                onChange={(e) => setTitle(e.target.value.slice(0, 60))}
                aria-label="Board title"
                spellCheck={false}
              />
              <span className="type-chip">{BOARD_TYPES.find((b) => b.id === boardType)?.label}</span>
            </div>
            <div className="stage-hint">
              <span>Drag parts to move</span>
              <span className="dot">·</span>
              <span>Delete removes the selected part</span>
            </div>
          </div>

          <BoardCanvas
            placed={placed}
            boardType={boardType}
            title={title}
            selectedUid={selectedUid}
            onSelect={selectPart}
            onMove={movePart}
            onAdd={addPart}
            onRemove={removePart}
          />

          <div className="check-strip" aria-label="Design check">
            <span className="check-title">
              <Icon name="check" size={14} />
              Design check
            </span>
            {checks.length === 0 && <span className="check-empty">Add parts to see design checks.</span>}
            {checks.map((c) => (
              <span key={c.label} className={`check-chip is-${c.status}`} title={c.detail}>
                <Icon name={c.status === 'ok' ? 'check' : c.status === 'warn' ? 'warn' : 'missing'} size={13} />
                {c.label}
              </span>
            ))}
          </div>
        </section>

        <div className="right-col">
          <Inspector
            placed={placed}
            selectedUid={selectedUid}
            previewType={previewType}
            onSelect={(uid) => selectPart(uid)}
            onRemove={removePart}
            onBack={() => {
              setSelectedUid(null);
              setPreviewType(null);
            }}
            onAddType={addPartAtFreeSpot}
          />
          <AiPanel
            messages={messages}
            thinking={thinking}
            engineLabel={engineLabel}
            engineTitle={engineTitle}
            suggestions={SUGGESTIONS[boardType]}
            onSend={sendMessage}
          />
        </div>
      </main>
    </div>
  );
}
