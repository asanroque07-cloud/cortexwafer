import { useEffect, useRef, useState } from 'react';
import { BOARD_TYPES, boardNoun } from './types';
import type { AiResponse, BoardConfig, BoardShape, BoardType, ChatMessage, PlacedComponent } from './types';
import { getDef } from './data/catalog';
import {
  BOARD_LIMITS,
  BOARD_PRESETS,
  DEFAULT_BOARD,
  boardPx,
  boardScale,
  findFreeSpot,
  findOverlaps,
  fitParts,
  layoutTypes,
  remapParts,
  scaledSize,
  slotGuides,
  slotTarget,
  spotBlocked,
} from './lib/layout';
import { checkDesign } from './lib/rules';
import { AiPanel } from './components/AiPanel';
import { BoardCanvas } from './components/BoardCanvas';
import { Icon } from './components/Icon';
import { Inspector } from './components/Inspector';
import { Palette } from './components/Palette';

const STORAGE_KEY = 'circuitforge:v1';
const LEGACY_W = 960;
const LEGACY_H = 640;

let idCounter = 0;
function nextId(prefix = 'p'): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface SavedState {
  boardType: BoardType;
  title: string;
  placed: PlacedComponent[];
  board: BoardConfig;
}

function loadBoard(raw: unknown): BoardConfig {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Partial<BoardConfig>;
  const num = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(max, Math.max(min, Math.round(value)))
      : fallback;
  const width = num(b.width, BOARD_LIMITS.minW, BOARD_LIMITS.maxW, DEFAULT_BOARD.width);
  const height = num(b.height, BOARD_LIMITS.minH, BOARD_LIMITS.maxH, DEFAULT_BOARD.height);
  const corner = num(b.corner, BOARD_LIMITS.minCorner, BOARD_LIMITS.maxCorner, DEFAULT_BOARD.corner);
  const shape: BoardShape =
    b.shape === 'rect' || b.shape === 'rounded' || b.shape === 'chamfer' ? b.shape : DEFAULT_BOARD.shape;
  const preset = BOARD_PRESETS.some((p) => p.id === b.preset)
    ? (b.preset as string)
    : (BOARD_PRESETS.find((p) => p.width === width && p.height === height)?.id ?? 'custom');
  return { preset, width, height, shape, corner };
}

function loadSaved(): SavedState {
  const fallback: SavedState = {
    boardType: 'motherboard',
    title: 'Untitled Board',
    placed: [],
    board: DEFAULT_BOARD,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const data = JSON.parse(raw) as Partial<SavedState>;
    const boardType: BoardType = BOARD_TYPES.some((b) => b.id === data.boardType)
      ? (data.boardType as BoardType)
      : 'motherboard';
    const board = loadBoard(data.board);
    const hasBoard = Boolean(data.board && typeof data.board === 'object');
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
    let fitted = placed;
    if (placed.length > 0) {
      if (!hasBoard) {
        // Old saves used a 960 x 640 stage. Scale them onto the new board size.
        const px = boardPx(board);
        fitted = placed.map((p) => ({
          ...p,
          x: (p.x * px.w) / LEGACY_W,
          y: (p.y * px.h) / LEGACY_H,
        }));
      }
      fitted = fitParts(fitted, board);
    }
    return {
      boardType,
      title: typeof data.title === 'string' && data.title.trim() ? data.title : `Untitled ${boardNoun(boardType)}`,
      placed: fitted,
      board,
    };
  } catch {
    return fallback;
  }
}

const SUGGESTIONS: string[] = [
  'Build a gaming motherboard',
  'Build a robot controller',
  'Build a camera gadget with a touchscreen',
  'What does the VRM do?',
];

const GREETING: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  text: 'Hi! I am your build assistant. Tell me what you want to make, for example a gaming motherboard, a robot controller or a camera gadget. I will place the parts on the board and explain what each one does.',
};

export default function App() {
  const [initial] = useState(loadSaved);
  const [boardType, setBoardType] = useState<BoardType>(initial.boardType);
  const [board, setBoard] = useState<BoardConfig>(initial.board);
  const [title, setTitle] = useState<string>(initial.title);
  const [placed, setPlaced] = useState<PlacedComponent[]>(initial.placed);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [dragType, setDragType] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [thinking, setThinking] = useState(false);
  const [serverAi, setServerAi] = useState<{ engine: 'openai' | 'local'; model: string } | null>(null);
  const placedRef = useRef(placed);
  placedRef.current = placed;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ boardType, title, placed, board }));
    } catch {
      /* storage can be full or blocked; the app still works */
    }
  }, [boardType, title, placed, board]);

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

  function clearBoard() {
    if (placed.length === 0) return;
    if (!window.confirm('Clear all parts from the board?')) return;
    setPlaced([]);
    setSelectedUid(null);
    setPreviewType(null);
  }

  function changeBoard(next: BoardConfig) {
    const sameSize = next.width === board.width && next.height === board.height;
    if (sameSize) {
      if (
        next.shape === board.shape &&
        next.corner === board.corner &&
        next.preset === board.preset
      ) {
        return;
      }
      setBoard(next);
      return;
    }
    const prev = board;
    setBoard(next);
    setPlaced((cur) => (cur.length > 0 ? remapParts(cur, prev, next) : cur));
  }

  function addPart(type: string, x: number, y: number) {
    const def = getDef(type);
    if (!def) return;
    const uid = nextId();
    const s = boardScale(board);
    setPlaced((prev) => {
      let next: PlacedComponent[] = [...prev, { uid, type, x, y }];
      if (type === 'cpu') {
        // A cooler that sits on the empty CPU socket now mounts on the new CPU.
        const coolDef = getDef('cooler');
        const slot = slotTarget('cooler', [], board);
        if (coolDef && slot) {
          const cpuDim = scaledSize(def, s);
          const coolDim = scaledSize(coolDef, s);
          const sx = slot.x + slot.w / 2;
          const sy = slot.y + slot.h / 2;
          const mountX = x + (cpuDim.w - coolDim.w) / 2;
          const mountY = y + (cpuDim.h - coolDim.h) / 2;
          next = next.map((p) => {
            if (p.type !== 'cooler') return p;
            if (Math.abs(p.x + coolDim.w / 2 - sx) < 40 && Math.abs(p.y + coolDim.h / 2 - sy) < 40) {
              return { ...p, x: mountX, y: mountY };
            }
            return p;
          });
        }
      }
      return next;
    });
    setSelectedUid(uid);
    setPreviewType(null);
  }

  function addPartAtFreeSpot(type: string) {
    const def = getDef(type);
    if (!def) return;
    const s = boardScale(board);
    const dim = scaledSize(def, s);
    const current = placedRef.current;

    // Use the socket when it is free.
    const target = slotTarget(type, current, board);
    if (target && !spotBlocked(current, type, target.x, target.y, dim.w, dim.h, board)) {
      addPart(type, target.x, target.y);
      return;
    }

    // Otherwise find a free spot that keeps the other sockets clear.
    const avoid = slotGuides(board, current)
      .filter((g) => !g.occupied && g.type !== type)
      .map((g) => ({ x: g.x, y: g.y, w: g.w, h: g.h }));
    const pos = findFreeSpot(current, dim.w, dim.h, board, avoid);
    addPart(type, pos.x, pos.y);
  }

  function movePart(uid: string, x: number, y: number) {
    setPlaced((prev) => {
      const part = prev.find((p) => p.uid === uid);
      if (!part) return prev;
      const moved = prev.map((p) => (p.uid === uid ? { ...p, x, y } : p));
      if (part.type !== 'cpu') return moved;

      // A mounted cooler moves with the CPU.
      const cpuDef = getDef('cpu');
      const coolDef = getDef('cooler');
      if (!cpuDef || !coolDef) return moved;
      const s = boardScale(board);
      const cpuDim = scaledSize(cpuDef, s);
      const coolDim = scaledSize(coolDef, s);
      const oldX = part.x + (cpuDim.w - coolDim.w) / 2;
      const oldY = part.y + (cpuDim.h - coolDim.h) / 2;
      const nextX = x + (cpuDim.w - coolDim.w) / 2;
      const nextY = y + (cpuDim.h - coolDim.h) / 2;
      return moved.map((p) => {
        if (p.type !== 'cooler') return p;
        if (Math.abs(p.x - oldX) < 18 && Math.abs(p.y - oldY) < 18) {
          return { ...p, x: nextX, y: nextY };
        }
        return p;
      });
    });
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
      board,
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
        const valid = data.plan.components.filter((t) => Boolean(getDef(t)));
        applied = layoutTypes(valid, board).map((item) => ({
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

  const checks = checkDesign(
    placed.map((p) => p.type),
    findOverlaps(placed, board).length,
  );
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
        <Palette
          query={query}
          onQueryChange={setQuery}
          onAdd={addPartAtFreeSpot}
          onDragType={setDragType}
        />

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
            </div>
            <div className="stage-hint">
              <span>Drag parts to their sockets</span>
              <span className="dot">·</span>
              <span>Delete removes the selected part</span>
            </div>
          </div>

          <BoardCanvas
            board={board}
            placed={placed}
            title={title}
            selectedUid={selectedUid}
            dragType={dragType}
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
            board={board}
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
            onBoardChange={changeBoard}
            onBoardReset={() => changeBoard(DEFAULT_BOARD)}
          />
          <AiPanel
            messages={messages}
            thinking={thinking}
            engineLabel={engineLabel}
            engineTitle={engineTitle}
            suggestions={SUGGESTIONS}
            onSend={sendMessage}
          />
        </div>
      </main>
    </div>
  );
}
