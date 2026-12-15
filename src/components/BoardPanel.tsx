import { BOARD_LIMITS, BOARD_PRESETS } from '../lib/layout';
import type { BoardConfig, BoardShape } from '../types';
import { Icon } from './Icon';

interface BoardPanelProps {
  board: BoardConfig;
  onChange: (next: BoardConfig) => void;
  onReset: () => void;
}

const SHAPES: { id: BoardShape; label: string; d: string }[] = [
  { id: 'rect', label: 'Square corners', d: 'M5 6 H35 V20 H5 Z' },
  { id: 'rounded', label: 'Rounded corners', d: 'M11 6 H29 Q35 6 35 12 V14 Q35 20 29 20 H11 Q5 20 5 14 V12 Q5 6 11 6 Z' },
  { id: 'chamfer', label: 'Cut corners', d: 'M11 6 H29 L35 12 V14 L29 20 H11 L5 14 V12 Z' },
];

export function BoardPanel({ board, onChange, onReset }: BoardPanelProps) {
  function setSize(width: number, height: number) {
    const w = Math.min(BOARD_LIMITS.maxW, Math.max(BOARD_LIMITS.minW, Math.round(width)));
    const h = Math.min(BOARD_LIMITS.maxH, Math.max(BOARD_LIMITS.minH, Math.round(height)));
    const preset = BOARD_PRESETS.find((p) => p.width === w && p.height === h)?.id ?? 'custom';
    onChange({ ...board, width: w, height: h, preset });
  }

  function setCorner(corner: number) {
    const c = Math.min(BOARD_LIMITS.maxCorner, Math.max(BOARD_LIMITS.minCorner, Math.round(corner)));
    onChange({ ...board, corner: c });
  }

  const areaCm = Math.round((board.width / 10) * (board.height / 10));
  const cornerLabel = board.shape === 'chamfer' ? 'Corner cut' : 'Corner radius';

  return (
    <div className="inspector-body">
      <p className="board-lead">
        Design the motherboard itself. Parts snap to the gold socket marks. When you change the
        size, the parts stay inside the board.
      </p>

      <div className="insp-section">
        <h4>Size preset</h4>
        <div className="board-presets">
          {BOARD_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`board-preset${board.preset === p.id ? ' is-active' : ''}`}
              onClick={() => setSize(p.width, p.height)}
            >
              <strong>{p.label}</strong>
              <span>
                {p.width} × {p.height} mm
              </span>
            </button>
          ))}
          <button
            type="button"
            className={`board-preset${board.preset === 'custom' ? ' is-active' : ''}`}
            onClick={() => onChange({ ...board, preset: 'custom' })}
          >
            <strong>Custom</strong>
            <span>Your own size</span>
          </button>
        </div>
      </div>

      <div className="insp-section">
        <h4>Board size (mm)</h4>
        <div className="board-size-grid">
          <label className="board-field">
            <span className="board-field-top">
              <span>Width</span>
              <span className="board-number">
                <input
                  key={`w-${board.width}`}
                  type="number"
                  min={BOARD_LIMITS.minW}
                  max={BOARD_LIMITS.maxW}
                  defaultValue={board.width}
                  aria-label="Board width in millimetres"
                  onBlur={(e) => setSize(Number(e.target.value) || board.width, board.height)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  }}
                />
                <em>mm</em>
              </span>
            </span>
            <input
              type="range"
              className="board-range"
              min={BOARD_LIMITS.minW}
              max={BOARD_LIMITS.maxW}
              step={1}
              value={board.width}
              aria-label="Board width slider"
              onChange={(e) => setSize(Number(e.target.value), board.height)}
            />
          </label>

          <label className="board-field">
            <span className="board-field-top">
              <span>Height</span>
              <span className="board-number">
                <input
                  key={`h-${board.height}`}
                  type="number"
                  min={BOARD_LIMITS.minH}
                  max={BOARD_LIMITS.maxH}
                  defaultValue={board.height}
                  aria-label="Board height in millimetres"
                  onBlur={(e) => setSize(board.width, Number(e.target.value) || board.height)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  }}
                />
                <em>mm</em>
              </span>
            </span>
            <input
              type="range"
              className="board-range"
              min={BOARD_LIMITS.minH}
              max={BOARD_LIMITS.maxH}
              step={1}
              value={board.height}
              aria-label="Board height slider"
              onChange={(e) => setSize(board.width, Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      <div className="insp-section">
        <h4>Board shape</h4>
        <div className="board-shapes" role="group" aria-label="Board shape">
          {SHAPES.map((sh) => (
            <button
              key={sh.id}
              type="button"
              className={`board-shape${board.shape === sh.id ? ' is-active' : ''}`}
              aria-pressed={board.shape === sh.id}
              onClick={() => onChange({ ...board, shape: sh.id })}
            >
              <svg viewBox="0 0 40 26" width="40" height="26" aria-hidden="true">
                <path d={sh.d} />
              </svg>
              <span>{sh.label}</span>
            </button>
          ))}
        </div>
        {board.shape !== 'rect' && (
          <label className="board-field board-field-corner">
            <span className="board-field-top">
              <span>{cornerLabel}</span>
              <span className="board-number">
                <input
                  key={`c-${board.corner}`}
                  type="number"
                  min={BOARD_LIMITS.minCorner}
                  max={BOARD_LIMITS.maxCorner}
                  defaultValue={board.corner}
                  aria-label={`${cornerLabel} in millimetres`}
                  onBlur={(e) => setCorner(Number(e.target.value) || 0)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                  }}
                />
                <em>mm</em>
              </span>
            </span>
            <input
              type="range"
              className="board-range"
              min={BOARD_LIMITS.minCorner}
              max={BOARD_LIMITS.maxCorner}
              step={1}
              value={board.corner}
              aria-label={`${cornerLabel} slider`}
              onChange={(e) => setCorner(Number(e.target.value))}
            />
          </label>
        )}
      </div>

      <div className="board-facts">
        <div className="board-fact-row">
          <span>Board size</span>
          <strong>
            {board.width} × {board.height} mm
          </strong>
        </div>
        <div className="board-fact-row">
          <span>Area</span>
          <strong>{areaCm} cm²</strong>
        </div>
        <div className="board-fact-row">
          <span>Shape</span>
          <strong>{SHAPES.find((sh) => sh.id === board.shape)?.label}</strong>
        </div>
      </div>

      <div className="insp-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          <Icon name="back" size={13} />
          Reset to ATX
        </button>
      </div>
    </div>
  );
}
