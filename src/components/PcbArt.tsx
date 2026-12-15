import { useMemo } from 'react';
import { PX_PER_MM, boardPx } from '../lib/layout';
import type { BoardConfig, BoardShape } from '../types';

const PRESET_LABELS: Record<string, string> = {
  atx: 'ATX',
  matx: 'MICRO-ATX',
  itx: 'MINI-ITX',
  custom: 'CUSTOM',
};

/** Outline path of the PCB for the chosen shape. */
export function boardOutline(w: number, h: number, shape: BoardShape, cornerMm: number): string {
  const maxCorner = Math.min(w, h) / 2;
  const c = Math.max(0, Math.min(cornerMm * PX_PER_MM, maxCorner));
  if (shape === 'chamfer') {
    const k = Math.max(4, c);
    return `M ${k} 0 H ${w - k} L ${w} ${k} V ${h - k} L ${w - k} ${h} H ${k} L 0 ${h - k} V ${k} Z`;
  }
  const r = shape === 'rounded' ? Math.max(2, c) : Math.min(4, maxCorner);
  return [
    `M ${r} 0`,
    `H ${w - r}`,
    `Q ${w} 0 ${w} ${r}`,
    `V ${h - r}`,
    `Q ${w} ${h} ${w - r} ${h}`,
    `H ${r}`,
    `Q 0 ${h} 0 ${h - r}`,
    `V ${r}`,
    `Q 0 0 ${r} 0`,
    'Z',
  ].join(' ');
}

interface Art {
  traces: string[];
  pads: [number, number][];
  vias: [number, number][];
}

/** Copper traces and pads that follow the board size. */
function buildArt(w: number, h: number): Art {
  let seed = 20260;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const traces: string[] = [];
  const pads: [number, number][] = [];
  const vias: [number, number][] = [];
  const cols = Math.max(3, Math.round(w / 150));
  const rows = Math.max(3, Math.round(h / 140));
  const m = Math.min(56, w * 0.075);
  const cw = (w - m * 2) / cols;
  const ch = (h - m * 2) / rows;
  const f = (n: number) => n.toFixed(1);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x0 = m + c * cw + cw * (0.08 + rnd() * 0.22);
      const y0 = m + r * ch + ch * (0.16 + rnd() * 0.38);
      const len = cw * (0.28 + rnd() * 0.3);
      const dir = rnd() < 0.5 ? -1 : 1;
      const dy = dir * ch * (0.08 + rnd() * 0.16);
      const x1 = Math.min(w - m, x0 + len);
      const x2 = Math.min(w - m, x1 + Math.abs(dy));
      const y2 = Math.max(24, Math.min(h - 24, y0 + dy));
      const x3 = Math.min(w - m, x2 + cw * 0.16);
      traces.push(
        `M ${f(x0)} ${f(y0)} L ${f(x1)} ${f(y0)} L ${f(x2)} ${f(y2)} L ${f(x3)} ${f(y2)}`,
      );
      pads.push([x0, y0], [x3, y2]);
      vias.push([x1, y0], [x2, y2]);
    }
  }
  return { traces, pads, vias };
}

interface PcbArtProps {
  board: BoardConfig;
  title: string;
}

export function PcbArt({ board, title }: PcbArtProps) {
  const { w, h } = boardPx(board);
  const art = useMemo(() => buildArt(w, h), [w, h]);
  const outline = useMemo(
    () => boardOutline(w, h, board.shape, board.corner),
    [w, h, board.shape, board.corner],
  );

  const cornerPx = Math.min(board.corner * PX_PER_MM, Math.min(w, h) / 2);
  const inset = board.shape === 'chamfer' ? Math.max(26, cornerPx * 0.62 + 14) : 28;
  const holes: [number, number][] = [
    [inset, inset],
    [w - inset, inset],
    [inset, h - inset],
    [w - inset, h - inset],
  ];
  const label = title.toUpperCase().slice(0, 34);
  const preset = PRESET_LABELS[board.preset] ?? 'CUSTOM';
  const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  return (
    <svg
      className="pcb-art"
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pcb-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#145444" />
          <stop offset="48%" stopColor="#0d3b2e" />
          <stop offset="100%" stopColor="#082a21" />
        </linearGradient>
        <clipPath id="pcb-clip">
          <path d={outline} />
        </clipPath>
      </defs>

      <path d={outline} fill="url(#pcb-fill)" className="pcb-body" />
      <path d={outline} fill="none" stroke="#a7f3d0" strokeOpacity="0.26" strokeWidth="2.5" />

      <g clipPath="url(#pcb-clip)">
        <g
          fill="none"
          stroke="#43b98d"
          strokeOpacity="0.3"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {art.traces.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g fill="#e2bd63" fillOpacity="0.72">
          {art.pads.map(([x, y], i) => (
            <circle key={`p-${i}`} cx={x} cy={y} r="4.2" />
          ))}
        </g>
        <g fill="#43b98d" fillOpacity="0.22">
          {art.vias.map(([x, y], i) => (
            <circle key={`v-${i}`} cx={x} cy={y} r="4.6" />
          ))}
        </g>
        <g fill="none" stroke="#d9b45a" strokeOpacity="0.48" strokeWidth="2">
          {art.vias.map(([x, y], i) => (
            <circle key={`vr-${i}`} cx={x} cy={y} r="3" />
          ))}
        </g>

        {holes.map(([x, y]) => (
          <g key={`m-${x}-${y}`}>
            <circle
              cx={x}
              cy={y}
              r="15"
              fill="#07130f"
              fillOpacity="0.7"
              stroke="#d9b45a"
              strokeOpacity="0.65"
              strokeWidth="3"
            />
            <circle cx={x} cy={y} r="6.5" fill="#05090c" />
          </g>
        ))}

        <g fontFamily={mono} fill="#c7f5e3" fillOpacity="0.55">
          <text x="52" y="26" fontSize="11" letterSpacing="1.5">
            CIRCUITFORGE · REV 1.0
          </text>
          <text x="52" y={h - 44} fontSize="12" letterSpacing="1.2">
            {label || 'UNTITLED BOARD'}
          </text>
          <text x={w - 52} y={h - 44} fontSize="11" letterSpacing="1.2" textAnchor="end">
            {preset} · {board.width} × {board.height} MM
          </text>
        </g>
      </g>
    </svg>
  );
}
