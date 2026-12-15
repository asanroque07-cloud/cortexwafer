import { getDef } from '../data/catalog';

export const STAGE_W = 960;
export const STAGE_H = 640;
export const GRID = 20;

export function snap(value: number): number {
  return Math.round(value / GRID) * GRID;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function clampPos(x: number, y: number, w: number, h: number) {
  return {
    x: clamp(snap(x), 0, STAGE_W - w),
    y: clamp(snap(y), 0, STAGE_H - h),
  };
}

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  pad: number,
): boolean {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w + pad > b.x &&
    a.y < b.y + b.h + pad &&
    a.y + a.h + pad > b.y
  );
}

/**
 * Shelf packing: tall parts go first and share a row, small parts fill the
 * rows below. It tries tighter gaps until the whole board fits.
 */
export function layoutTypes(types: string[]): { type: string; x: number; y: number }[] {
  const defs = types
    .map((t) => getDef(t))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .sort((a, b) => b.h - a.h || b.w - a.w);

  const attempts = [
    { margin: 40, gap: 20 },
    { margin: 40, gap: 0 },
    { margin: 20, gap: 0 },
  ];

  let result: { type: string; x: number; y: number }[] = [];

  for (const { margin, gap } of attempts) {
    let x = margin;
    let y = margin;
    let rowH = 0;
    const out: { type: string; x: number; y: number }[] = [];
    for (const d of defs) {
      if (x + d.w > STAGE_W - margin + 1) {
        x = margin;
        y += rowH + gap;
        rowH = 0;
      }
      out.push({ type: d.id, x: snap(x), y: snap(y) });
      x += d.w + gap;
      rowH = Math.max(rowH, d.h);
    }
    result = out;
    if (y + rowH <= STAGE_H - 16) return out;
  }

  // Last resort for very large boards: keep inside the stage.
  return result.map((item) => {
    const d = getDef(item.type);
    if (!d) return item;
    const pos = clampPos(item.x, item.y, d.w, d.h);
    return { ...item, ...pos };
  });
}

/**
 * Find pairs of placed parts that overlap on the board. Overlapping parts can
 * touch each other's pins and make a short circuit.
 */
export function findOverlaps(
  placed: { type: string; x: number; y: number }[],
): { a: string; b: string }[] {
  const boxes = placed
    .map((p) => {
      const d = getDef(p.type);
      return d ? { id: p.type, x: p.x, y: p.y, w: d.w, h: d.h } : null;
    })
    .filter((b): b is { id: string; x: number; y: number; w: number; h: number } => Boolean(b));

  const pairs: { a: string; b: string }[] = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (overlapX > 6 && overlapY > 6) pairs.push({ a: a.id, b: b.id });
    }
  }
  return pairs;
}

/** Find a free grid spot for a new part (used when a palette item is clicked). */
export function findFreeSpot(
  placed: { type: string; x: number; y: number }[],
  w: number,
  h: number,
): { x: number; y: number } {
  const boxes = placed
    .map((p) => {
      const d = getDef(p.type);
      return d ? { x: p.x, y: p.y, w: d.w, h: d.h } : null;
    })
    .filter((b): b is { x: number; y: number; w: number; h: number } => Boolean(b));

  const pad = 8;
  for (let y = 40; y <= STAGE_H - h - 20; y += GRID) {
    for (let x = 40; x <= STAGE_W - w - 20; x += GRID) {
      const candidate = { x, y, w, h };
      if (!boxes.some((b) => overlaps(candidate, b, pad))) return { x, y };
    }
  }
  // Board is crowded: stagger the part near the center.
  return clampPos(STAGE_W / 2 - w / 2 + placed.length * 20, STAGE_H / 2 - h / 2 + placed.length * 20, w, h);
}
