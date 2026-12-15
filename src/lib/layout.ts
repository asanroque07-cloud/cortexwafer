import { getDef } from '../data/catalog';
import type { BoardConfig, ComponentDef, PlacedComponent } from '../types';

/** 1 millimetre of board = 2.8 stage pixels. */
export const PX_PER_MM = 2.8;
/** Stage size (pixels) of the default ATX board. The realistic socket map is built for this size. */
export const BASE_W = 854;
export const BASE_H = 683;
export const GRID = 20;

export const DEFAULT_BOARD: BoardConfig = {
  preset: 'atx',
  width: 305,
  height: 244,
  shape: 'rounded',
  corner: 10,
};

export const BOARD_PRESETS = [
  { id: 'atx', label: 'ATX', width: 305, height: 244, note: 'Full desktop board' },
  { id: 'matx', label: 'Micro-ATX', width: 244, height: 244, note: 'Compact desktop' },
  { id: 'itx', label: 'Mini-ITX', width: 170, height: 170, note: 'Small form factor' },
] as const;

export const BOARD_LIMITS = {
  minW: 140,
  maxW: 420,
  minH: 120,
  maxH: 420,
  minCorner: 0,
  maxCorner: 40,
};

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function boardPx(board: BoardConfig): { w: number; h: number } {
  return {
    w: Math.round(board.width * PX_PER_MM),
    h: Math.round(board.height * PX_PER_MM),
  };
}

/** Parts shrink and grow with the board, so the layout keeps the same proportions. */
export function boardScale(board: BoardConfig): number {
  const { w, h } = boardPx(board);
  return Math.min(w / BASE_W, h / BASE_H);
}

export function scaledSize(def: ComponentDef, s: number): { w: number; h: number } {
  return { w: def.w * s, h: def.h * s };
}

export function snap(value: number): number {
  return Math.round(value / GRID) * GRID;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Keep a box inside the board. No grid snap. */
export function clampBox(x: number, y: number, w: number, h: number, board: BoardConfig): { x: number; y: number } {
  const { w: W, h: H } = boardPx(board);
  return {
    x: clamp(x, 0, W - w),
    y: clamp(y, 0, H - h),
  };
}

/** Keep a part inside the board and on the 20 px grid. */
export function clampPos(
  x: number,
  y: number,
  w: number,
  h: number,
  board: BoardConfig,
): { x: number; y: number } {
  const { w: W, h: H } = boardPx(board);
  return {
    x: clamp(snap(x), 0, W - w),
    y: clamp(snap(y), 0, H - h),
  };
}

/* ------------------------------- Socket map ------------------------------- */

export interface SlotDef {
  type: string;
  label: string;
  /** Centre of the socket as a fraction of the board width and height. */
  fx: number;
  fy: number;
}

/**
 * Realistic motherboard socket positions: CPU top-centre-left, memory slots to
 * its right, VRM and 8-pin power top-left, 24-pin power on the right edge,
 * PCIe slots below the CPU, chipset and BIOS bottom-right, and ports along the
 * bottom edge.
 */
export const SLOTS: SlotDef[] = [
  { type: 'eps8', label: 'EPS 8-PIN', fx: 0.1054, fy: 0.1025 },
  { type: 'vrm', label: 'VRM', fx: 0.1229, fy: 0.2635 },
  { type: 'cpu', label: 'CPU SOCKET', fx: 0.363, fy: 0.2416 },
  { type: 'cooler', label: 'CPU COOLER', fx: 0.363, fy: 0.2416 },
  { type: 'ram', label: 'DDR5', fx: 0.5679, fy: 0.2269 },
  { type: 'wifi', label: 'WI-FI', fx: 0.849, fy: 0.1245 },
  { type: 'atx24', label: '24-PIN ATX', fx: 0.918, fy: 0.3148 },
  { type: 'nvme', label: 'M.2 NVME', fx: 0.3689, fy: 0.4685 },
  { type: 'gpu', label: 'PCIe x16', fx: 0.2225, fy: 0.6223 },
  { type: 'sata', label: 'SATA', fx: 0.6557, fy: 0.4685 },
  { type: 'fan_header', label: 'FAN', fx: 0.4333, fy: 0.6296 },
  { type: 'chipset', label: 'CHIPSET', fx: 0.6323, fy: 0.6662 },
  { type: 'bios', label: 'BIOS', fx: 0.8197, fy: 0.5271 },
  { type: 'cmos', label: 'CMOS', fx: 0.8255, fy: 0.6735 },
  { type: 'pcie_x1', label: 'PCIe x1', fx: 0.1054, fy: 0.7613 },
  { type: 'debug', label: 'DEBUG', fx: 0.2752, fy: 0.7687 },
  { type: 'rgb', label: 'ARGB', fx: 0.4157, fy: 0.7687 },
  { type: 'hdmi', label: 'HDMI', fx: 0.1112, fy: 0.9078 },
  { type: 'ethernet', label: 'LAN', fx: 0.2635, fy: 0.9078 },
  { type: 'audio', label: 'AUDIO', fx: 0.4215, fy: 0.9078 },
  { type: 'usbc', label: 'USB-C', fx: 0.5913, fy: 0.9078 },
  { type: 'usb3', label: 'USB 3', fx: 0.7553, fy: 0.9078 },
];

const SLOT_MAP = new Map<string, SlotDef>(SLOTS.map((s) => [s.type, s]));

/** A cooler sits on top of the CPU. That overlap is correct and is not a short circuit. */
export function pairAllowed(a: string, b: string): boolean {
  return (a === 'cpu' && b === 'cooler') || (a === 'cooler' && b === 'cpu');
}

export interface SlotTarget {
  slotId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Where a part type should sit on this board. The cooler mounts on the CPU when
 * one is on the board. Returns null for parts with no fixed socket.
 */
export function slotTarget(
  type: string,
  placed: { uid?: string; type: string; x: number; y: number }[],
  board: BoardConfig,
  excludeUid?: string,
): SlotTarget | null {
  const def = getDef(type);
  const slot = SLOT_MAP.get(type);
  if (!def || !slot) return null;
  const s = boardScale(board);
  const dim = scaledSize(def, s);
  const { w: W, h: H } = boardPx(board);

  if (type === 'cooler') {
    const cpu = placed.find((p) => p.type === 'cpu' && p.uid !== excludeUid);
    const cpuDef = getDef('cpu');
    if (cpu && cpuDef) {
      const cpuDim = scaledSize(cpuDef, s);
      return {
        slotId: type,
        x: cpu.x + (cpuDim.w - dim.w) / 2,
        y: cpu.y + (cpuDim.h - dim.h) / 2,
        w: dim.w,
        h: dim.h,
      };
    }
  }

  const cx = slot.fx * W;
  const cy = slot.fy * H;
  const pos = clampBox(cx - dim.w / 2, cy - dim.h / 2, dim.w, dim.h, board);
  return { slotId: slot.type, x: pos.x, y: pos.y, w: dim.w, h: dim.h };
}

export interface SlotGuide extends Rect {
  type: string;
  label: string;
  occupied: boolean;
}

/** The socket footprints drawn on the board. Occupied sockets are hidden. */
export function slotGuides(
  board: BoardConfig,
  placed: { uid?: string; type: string; x: number; y: number }[],
): SlotGuide[] {
  const s = boardScale(board);
  const guides: SlotGuide[] = [];
  for (const slot of SLOTS) {
    const target = slotTarget(slot.type, placed, board);
    if (!target) continue;
    const tcx = target.x + target.w / 2;
    const tcy = target.y + target.h / 2;
    const occupied = placed.some((p) => {
      if (p.type !== slot.type) return false;
      const d = getDef(p.type);
      if (!d) return false;
      const dim = scaledSize(d, s);
      return Math.abs(p.x + dim.w / 2 - tcx) < 40 && Math.abs(p.y + dim.h / 2 - tcy) < 40;
    });
    guides.push({ type: slot.type, label: slot.label, x: target.x, y: target.y, w: target.w, h: target.h, occupied });
  }
  // A cooler is on the CPU, so its footprint is behind the CPU part.
  guides.sort((a, b) => Number(a.type === 'cooler') - Number(b.type === 'cooler'));
  return guides;
}

/* --------------------------------- Overlap -------------------------------- */

export function spotBlocked(
  placed: { uid?: string; type: string; x: number; y: number }[],
  type: string,
  x: number,
  y: number,
  w: number,
  h: number,
  board: BoardConfig,
  ignoreUid?: string,
): boolean {
  const s = boardScale(board);
  const pad = 4;
  return placed.some((o) => {
    if (o.uid && o.uid === ignoreUid) return false;
    if (pairAllowed(type, o.type)) return false;
    const od = getDef(o.type);
    if (!od) return false;
    const dim = scaledSize(od, s);
    return x < o.x + dim.w + pad && x + w + pad > o.x && y < o.y + dim.h + pad && y + h + pad > o.y;
  });
}

/**
 * Find pairs of placed parts that overlap on the board. Overlapping parts can
 * touch each other's pins and make a short circuit. A cooler on a CPU is fine.
 */
export function findOverlaps(
  placed: { type: string; x: number; y: number }[],
  board: BoardConfig,
): { a: string; b: string }[] {
  const s = boardScale(board);
  const boxes = placed
    .map((p) => {
      const d = getDef(p.type);
      return d ? { id: p.type, x: p.x, y: p.y, ...scaledSize(d, s) } : null;
    })
    .filter((b): b is { id: string; x: number; y: number; w: number; h: number } => Boolean(b));

  const pad = 3;
  const pairs: { a: string; b: string }[] = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (pairAllowed(a.id, b.id)) continue;
      const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (overlapX > pad && overlapY > pad) pairs.push({ a: a.id, b: b.id });
    }
  }
  return pairs;
}

function rectsHit(a: Rect, b: Rect, pad = 0): boolean {
  return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
}

/** Find a free grid spot for a new part, keeping clear of sockets in `avoid`. */
export function findFreeSpot(
  placed: { type: string; x: number; y: number }[],
  w: number,
  h: number,
  board: BoardConfig,
  avoid: Rect[] = [],
): { x: number; y: number } {
  const { w: W, h: H } = boardPx(board);
  const s = boardScale(board);
  const boxes = placed
    .map((p) => {
      const d = getDef(p.type);
      return d ? { type: p.type, x: p.x, y: p.y, ...scaledSize(d, s) } : null;
    })
    .filter((b): b is { type: string; x: number; y: number; w: number; h: number } => Boolean(b));

  const pad = 8;
  const startX = 20;
  const startY = 20;
  const maxX = W - w - 20;
  const maxY = H - h - 20;

  for (let pass = 0; pass < 2; pass += 1) {
    const useAvoid = pass === 0 && avoid.length > 0;
    for (let y = startY; y <= maxY; y += GRID) {
      for (let x = startX; x <= maxX; x += GRID) {
        const candidate = { x, y, w, h };
        if (useAvoid && avoid.some((r) => rectsHit(candidate, r, 0))) continue;
        if (!boxes.some((b) => rectsHit(candidate, b, pad))) return { x, y };
      }
    }
  }
  const used = placed.length;
  const fallbackX = (W - w) / 2 + ((used % 5) - 2) * GRID;
  const fallbackY = (H - h) / 2 + ((used % 3) - 1) * GRID;
  return clampBox(fallbackX, fallbackY, w, h, board);
}

/* -------------------------------- Builders -------------------------------- */

/**
 * Place a list of part types on the board. Motherboard parts go to their own
 * socket when the socket is free; other parts fill the free space around them.
 */
export function layoutTypes(
  types: string[],
  board: BoardConfig,
): { type: string; x: number; y: number }[] {
  const s = boardScale(board);
  const placed: { type: string; x: number; y: number }[] = [];
  const seen = new Set<string>();

  for (const type of types) {
    if (seen.has(type)) continue;
    seen.add(type);
    const def = getDef(type);
    if (!def) continue;
    const dim = scaledSize(def, s);

    let pos: { x: number; y: number } | null = null;
    const target = slotTarget(type, placed, board);
    if (target && !spotBlocked(placed, type, target.x, target.y, dim.w, dim.h, board)) {
      pos = { x: target.x, y: target.y };
    }
    if (!pos) {
      const guides = slotGuides(board, placed).filter((g) => !g.occupied && g.type !== type);
      pos = findFreeSpot(placed, dim.w, dim.h, board, guides);
    }
    placed.push({ type, x: pos.x, y: pos.y });
  }
  return placed;
}

/** Clamp every part into the board. Parts that collide move to the nearest free spot. */
export function fitParts(placed: PlacedComponent[], board: BoardConfig): PlacedComponent[] {
  const s = boardScale(board);
  const out: PlacedComponent[] = [];
  for (const p of placed) {
    const def = getDef(p.type);
    if (!def) continue;
    const dim = scaledSize(def, s);
    let pos = clampBox(p.x, p.y, dim.w, dim.h, board);
    if (spotBlocked(out, p.type, pos.x, pos.y, dim.w, dim.h, board)) {
      const spot = findFreeSpot(out, dim.w, dim.h, board);
      if (!spotBlocked(out, p.type, spot.x, spot.y, dim.w, dim.h, board)) pos = spot;
    }
    out.push({ ...p, x: pos.x, y: pos.y });
  }
  return out;
}

/** Keep the design when the board size changes: scale positions, then fit them. */
export function remapParts(
  placed: PlacedComponent[],
  from: BoardConfig,
  to: BoardConfig,
): PlacedComponent[] {
  const a = boardPx(from);
  const b = boardPx(to);
  const moved = placed.map((p) => ({
    ...p,
    x: snap((p.x * b.w) / a.w),
    y: snap((p.y * b.h) / a.h),
  }));
  return fitParts(moved, to);
}
