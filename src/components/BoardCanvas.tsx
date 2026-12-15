import { useEffect, useRef, useState } from 'react';
import { getDef } from '../data/catalog';
import { STAGE_H, STAGE_W, clampPos } from '../lib/layout';
import type { BoardType, PlacedComponent } from '../types';
import { Icon } from './Icon';

const DRAG_MIME = 'application/x-circuit-part';

interface BoardCanvasProps {
  placed: PlacedComponent[];
  boardType: BoardType;
  title: string;
  selectedUid: string | null;
  onSelect: (uid: string | null) => void;
  onMove: (uid: string, x: number, y: number) => void;
  onAdd: (type: string, x: number, y: number) => void;
  onRemove: (uid: string) => void;
}

const TRACES = [
  'M 60 160 H 240 L 280 200 H 420',
  'M 60 200 H 200 L 240 240 H 400',
  'M 520 60 V 160 L 560 200 H 700',
  'M 760 60 V 220 L 720 260 H 600',
  'M 60 420 H 180 L 220 380 H 360 L 400 340 H 560',
  'M 900 140 H 820 L 780 180 V 300',
  'M 880 400 H 760 L 720 440 H 560',
  'M 60 540 H 260 L 300 500 H 460',
  'M 520 580 H 700 L 740 540 H 880',
  'M 660 300 V 380 L 620 420 V 520',
  'M 300 300 V 420 L 340 460 H 500',
  'M 120 300 H 200 L 240 340 V 420',
  'M 880 260 V 340 L 840 380',
  'M 480 120 H 360 L 320 160 H 200',
  'M 60 90 H 140 L 180 130 V 260',
  'M 900 560 H 800 L 760 520 V 460',
];

const PADS: [number, number][] = [
  [60, 160], [420, 200], [60, 200], [400, 240], [520, 60], [700, 200], [760, 60],
  [600, 260], [60, 420], [560, 340], [900, 140], [780, 300], [880, 400], [560, 440],
  [60, 540], [460, 500], [520, 580], [880, 540], [660, 300], [620, 520], [300, 300],
  [500, 460], [120, 300], [240, 420], [880, 260], [840, 380], [480, 120], [200, 160],
  [60, 90], [180, 260], [900, 560], [760, 460],
];

const VIAS: [number, number][] = [
  [280, 200], [240, 240], [560, 200], [720, 260], [220, 380], [400, 340], [780, 180],
  [720, 440], [300, 500], [740, 540], [620, 420], [340, 460], [200, 340], [840, 380],
  [320, 160], [180, 130],
];

function PcbArt({ title }: { title: string }) {
  const label = title.toUpperCase().slice(0, 34);
  return (
    <svg className="pcb-art" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} width={STAGE_W} height={STAGE_H} aria-hidden="true">
      <g fill="none" stroke="#43b98d" strokeOpacity="0.3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {TRACES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g fill="#43b98d" fillOpacity="0.22">
        {VIAS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" />
        ))}
      </g>
      <g fill="none" stroke="#d9b45a" strokeOpacity="0.5" strokeWidth="2">
        {VIAS.map(([x, y]) => (
          <circle key={`v-${x}-${y}`} cx={x} cy={y} r="3" />
        ))}
      </g>
      <g fill="#e2bd63" fillOpacity="0.75">
        {PADS.map(([x, y]) => (
          <circle key={`p-${x}-${y}`} cx={x} cy={y} r="4.6" />
        ))}
      </g>
      {/* Mounting holes */}
      {[
        [26, 26],
        [STAGE_W - 26, 26],
        [26, STAGE_H - 26],
        [STAGE_W - 26, STAGE_H - 26],
      ].map(([x, y]) => (
        <g key={`m-${x}-${y}`}>
          <circle cx={x} cy={y} r="16" fill="#07130f" fillOpacity="0.7" stroke="#d9b45a" strokeOpacity="0.65" strokeWidth="3" />
          <circle cx={x} cy={y} r="7" fill="#05090c" />
        </g>
      ))}
      {/* Board edge line */}
      <rect x="10" y="10" width={STAGE_W - 20} height={STAGE_H - 20} rx="14" fill="none" stroke="#a7f3d0" strokeOpacity="0.16" strokeWidth="2" />
      <g fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" fill="#c7f5e3" fillOpacity="0.55">
        <text x="34" y="44" fontSize="11" letterSpacing="1.5">
          CIRCUITFORGE · REV 1.0
        </text>
        <text x="34" y={STAGE_H - 34} fontSize="12" letterSpacing="1.2">
          {label || 'UNTITLED BOARD'}
        </text>
        <text x={STAGE_W - 34} y={STAGE_H - 34} fontSize="11" letterSpacing="1.2" textAnchor="end">
          PCB-01
        </text>
      </g>
    </svg>
  );
}

export function BoardCanvas({
  placed,
  boardType,
  title,
  selectedUid,
  onSelect,
  onMove,
  onAdd,
  onRemove,
}: BoardCanvasProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ uid: string; dx: number; dy: number } | null>(null);
  const [scale, setScale] = useState(0.85);
  const [dropActive, setDropActive] = useState(false);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const update = () => {
      const available = Math.max(200, el.clientWidth - 24);
      setScale(Math.max(0.3, Math.min(1, available / STAGE_W)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function toStage(clientX: number, clientY: number) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
  }

  function handlePartPointerDown(event: React.PointerEvent<HTMLDivElement>, part: PlacedComponent) {
    if (event.button !== 0) return;
    event.stopPropagation();
    const def = getDef(part.type);
    if (!def) return;
    const p = toStage(event.clientX, event.clientY);
    dragRef.current = { uid: part.uid, dx: p.x - part.x, dy: p.y - part.y };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    onSelect(part.uid);
  }

  function handlePartPointerMove(event: React.PointerEvent<HTMLDivElement>, part: PlacedComponent) {
    const drag = dragRef.current;
    if (!drag || drag.uid !== part.uid) return;
    const def = getDef(part.type);
    if (!def) return;
    const p = toStage(event.clientX, event.clientY);
    const pos = clampPos(p.x - drag.dx, p.y - drag.dy, def.w, def.h);
    if (pos.x !== part.x || pos.y !== part.y) onMove(part.uid, pos.x, pos.y);
  }

  function handlePartPointerEnd(event: React.PointerEvent<HTMLDivElement>, part: PlacedComponent) {
    if (dragRef.current?.uid === part.uid) dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    if (!dropActive) setDropActive(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropActive(false);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDropActive(false);
    const type = event.dataTransfer.getData(DRAG_MIME) || event.dataTransfer.getData('text/plain');
    const def = getDef(type);
    if (!def || !def.boards.includes(boardType)) return;
    const p = toStage(event.clientX, event.clientY);
    const pos = clampPos(p.x - def.w / 2, p.y - def.h / 2, def.w, def.h);
    onAdd(def.id, pos.x, pos.y);
  }

  return (
    <div className="canvas-outer" ref={outerRef}>
      <div
        ref={wrapRef}
        className={`canvas-wrap${dropActive ? ' is-drop' : ''}`}
        style={{ width: STAGE_W * scale, height: STAGE_H * scale }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div
          className="stage"
          style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
          onPointerDown={() => onSelect(null)}
        >
          <PcbArt title={title} />
          <div className="stage-grid" />
          <div className="stage-shade" />

          {placed.map((part) => {
            const def = getDef(part.type);
            if (!def) return null;
            const selected = part.uid === selectedUid;
            const compact = def.h < 80;
            const narrow = def.w <= 90;
            return (
              <div
                key={part.uid}
                className={`part${selected ? ' is-selected' : ''}${compact ? ' is-compact' : ''}${narrow ? ' is-narrow' : ''}`}
                style={{
                  left: part.x,
                  top: part.y,
                  width: def.w,
                  height: def.h,
                  ['--tone' as string]: def.accent,
                }}
                title={`${def.name} — ${def.role}`}
                onPointerDown={(e) => handlePartPointerDown(e, part)}
                onPointerMove={(e) => handlePartPointerMove(e, part)}
                onPointerUp={(e) => handlePartPointerEnd(e, part)}
                onPointerCancel={(e) => handlePartPointerEnd(e, part)}
              >
                <span className="part-icon">
                  <Icon name={def.icon} size={compact ? 18 : narrow ? 24 : 26} />
                </span>
                <span className="part-text">
                  <span className="part-name">{def.shortName ?? def.name}</span>
                  {!compact && <span className="part-role">{def.role}</span>}
                </span>
                <button
                  type="button"
                  className="part-remove"
                  aria-label={`Remove ${def.name}`}
                  title="Remove part"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(part.uid);
                  }}
                >
                  <Icon name="close" size={12} />
                </button>
              </div>
            );
          })}

          {placed.length === 0 && (
            <div className="stage-empty">
              <div className="stage-empty-card">
                <span className="stage-empty-icon">
                  <Icon name="box" size={30} />
                </span>
                <strong>Drop parts here</strong>
                <p>
                  Drag a part from the library, or ask the AI builder to make a whole board for you.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
