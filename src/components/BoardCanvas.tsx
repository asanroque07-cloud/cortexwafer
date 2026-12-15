import { useEffect, useMemo, useRef, useState } from 'react';
import { getDef } from '../data/catalog';
import {
  boardPx,
  boardScale,
  clampPos,
  scaledSize,
  slotGuides,
  slotTarget,
  spotBlocked,
} from '../lib/layout';
import type { BoardConfig, PlacedComponent } from '../types';
import { Icon } from './Icon';
import { PcbArt } from './PcbArt';

const DRAG_MIME = 'application/x-circuit-part';

interface BoardCanvasProps {
  board: BoardConfig;
  placed: PlacedComponent[];
  title: string;
  selectedUid: string | null;
  dragType: string | null;
  onSelect: (uid: string | null) => void;
  onMove: (uid: string, x: number, y: number) => void;
  onAdd: (type: string, x: number, y: number) => void;
  onRemove: (uid: string) => void;
}

export function BoardCanvas({
  board,
  placed,
  title,
  selectedUid,
  dragType,
  onSelect,
  onMove,
  onAdd,
  onRemove,
}: BoardCanvasProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ uid: string; dx: number; dy: number } | null>(null);
  const [zoom, setZoom] = useState(0.85);
  const [dropActive, setDropActive] = useState(false);
  const [snapSlot, setSnapSlot] = useState<string | null>(null);

  const { w: W, h: H } = boardPx(board);
  const s = boardScale(board);
  const snapDistance = Math.max(80 * s, 56);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const update = () => {
      const available = Math.max(200, el.clientWidth - 24);
      setZoom(Math.max(0.3, Math.min(1.6, available / W)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [W]);

  const guides = useMemo(
    () => slotGuides(board, placed).filter((g) => !g.occupied),
    [board, placed],
  );

  function toStage(clientX: number, clientY: number) {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom };
  }

  /**
   * Work out where a part lands. Near its socket the part snaps in and the
   * socket lights up. Else it stays where it was dropped.
   */
  function resolveDrop(type: string, clientX: number, clientY: number, excludeUid?: string) {
    const def = getDef(type);
    if (!def) return null;
    const dim = scaledSize(def, s);
    const st = toStage(clientX, clientY);
    const raw = clampPos(st.x - dim.w / 2, st.y - dim.h / 2, dim.w, dim.h, board);
    const others = placed.filter((p) => p.uid !== excludeUid);
    const target = slotTarget(type, others, board, excludeUid);
    if (target && !spotBlocked(others, type, target.x, target.y, dim.w, dim.h, board, excludeUid)) {
      const dx = raw.x + dim.w / 2 - (target.x + target.w / 2);
      const dy = raw.y + dim.h / 2 - (target.y + target.h / 2);
      if (Math.hypot(dx, dy) <= snapDistance) {
        return { x: target.x, y: target.y, slot: target.slotId };
      }
    }
    return { x: raw.x, y: raw.y, slot: null };
  }

  function handlePartPointerDown(event: React.PointerEvent<HTMLDivElement>, part: PlacedComponent) {
    if (event.button !== 0) return;
    event.stopPropagation();
    const def = getDef(part.type);
    if (!def) return;
    const p = toStage(event.clientX, event.clientY);
    dragRef.current = { uid: part.uid, dx: p.x - part.x, dy: p.y - part.y };
    setSnapSlot(null);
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
    const dim = scaledSize(def, s);
    const p = toStage(event.clientX, event.clientY);
    const raw = clampPos(p.x - drag.dx, p.y - drag.dy, dim.w, dim.h, board);
    const others = placed.filter((o) => o.uid !== part.uid);
    const target = slotTarget(part.type, others, board, part.uid);
    let pos = raw;
    let slot: string | null = null;

    if (target && !spotBlocked(others, part.type, target.x, target.y, dim.w, dim.h, board, part.uid)) {
      const dx = raw.x - target.x;
      const dy = raw.y - target.y;
      if (Math.hypot(dx, dy) <= snapDistance) {
        pos = { x: target.x, y: target.y };
        slot = target.slotId;
      }
    }

    setSnapSlot((cur) => (cur === slot ? cur : slot));
    if (pos.x !== part.x || pos.y !== part.y) onMove(part.uid, pos.x, pos.y);
  }

  function handlePartPointerEnd(event: React.PointerEvent<HTMLDivElement>, part: PlacedComponent) {
    if (dragRef.current?.uid === part.uid) dragRef.current = null;
    setSnapSlot(null);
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
    if (dragType) {
      const res = resolveDrop(dragType, event.clientX, event.clientY);
      const slot = res?.slot ?? null;
      setSnapSlot((cur) => (cur === slot ? cur : slot));
    }
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropActive(false);
      setSnapSlot(null);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDropActive(false);
    setSnapSlot(null);
    const type =
      event.dataTransfer.getData(DRAG_MIME) || event.dataTransfer.getData('text/plain') || dragType || '';
    const def = getDef(type);
    if (!def) return;
    const res = resolveDrop(def.id, event.clientX, event.clientY);
    if (res) onAdd(def.id, res.x, res.y);
  }

  return (
    <div className="canvas-outer" ref={outerRef}>
      <div
        ref={wrapRef}
        className={`canvas-wrap${dropActive ? ' is-drop' : ''}`}
        style={{ width: W * zoom, height: H * zoom }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div
          className="stage"
          style={{ width: W, height: H, transform: `scale(${zoom})` }}
          onPointerDown={() => onSelect(null)}
        >
          <PcbArt board={board} title={title} />
          <div className="stage-shade" />

          {guides.map((g) => (
            <div
              key={g.type}
              className={`slot-guide${snapSlot === g.type ? ' is-snap' : ''}`}
              style={{
                left: g.x,
                top: g.y,
                width: g.w,
                height: g.h,
                fontSize: `${Math.max(8, 11 * s)}px`,
              }}
            >
              <span>{g.label}</span>
            </div>
          ))}

          {placed.map((part) => {
            const def = getDef(part.type);
            if (!def) return null;
            const dim = scaledSize(def, s);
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
                  width: dim.w,
                  height: dim.h,
                  ['--tone' as string]: def.accent,
                }}
                title={`${def.name} — ${def.role}`}
                onPointerDown={(e) => handlePartPointerDown(e, part)}
                onPointerMove={(e) => handlePartPointerMove(e, part)}
                onPointerUp={(e) => handlePartPointerEnd(e, part)}
                onPointerCancel={(e) => handlePartPointerEnd(e, part)}
              >
                <div
                  className="part-inner"
                  style={{ width: def.w, height: def.h, transform: `scale(${s})` }}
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
              </div>
            );
          })}

          {placed.length === 0 && (
            <div className="stage-empty">
              <div className="stage-empty-card">
                <span className="stage-empty-icon">
                  <Icon name="box" size={30} />
                </span>
                <strong>Drop parts on a socket</strong>
                <p>
                  Drag a part from the library onto the gold socket marks, or ask the AI builder to
                  make hardware for you.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
