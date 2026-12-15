import { useEffect, useState } from 'react';
import { CATEGORIES, getDef } from '../data/catalog';
import type { BoardConfig, PlacedComponent } from '../types';
import { BoardPanel } from './BoardPanel';
import { Icon } from './Icon';
import { LearnPanel } from './LearnPanel';
import { PlayPanel } from './PlayPanel';

interface InspectorProps {
  board: BoardConfig;
  placed: PlacedComponent[];
  selectedUid: string | null;
  previewType: string | null;
  onSelect: (uid: string) => void;
  onRemove: (uid: string) => void;
  onBack: () => void;
  onAddType: (type: string) => void;
  onBoardChange: (next: BoardConfig) => void;
  onBoardReset: () => void;
}

type Tab = 'parts' | 'board' | 'learn' | 'play';

export function Inspector({
  board,
  placed,
  selectedUid,
  previewType,
  onSelect,
  onRemove,
  onBack,
  onAddType,
  onBoardChange,
  onBoardReset,
}: InspectorProps) {
  const [tab, setTab] = useState<Tab>('parts');

  useEffect(() => {
    if (selectedUid || previewType) setTab('parts');
  }, [selectedUid, previewType]);

  const part = selectedUid ? placed.find((p) => p.uid === selectedUid) : undefined;
  const def = part ? getDef(part.type) : previewType ? getDef(previewType) : undefined;
  const isPreview = !part && Boolean(def);

  return (
    <section className="panel inspector" aria-label="Build tools">
      <div className="panel-head inspector-head">
        <div className="info-tabs" role="tablist" aria-label="Build tools">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'parts'}
            className={tab === 'parts' ? 'is-active' : ''}
            onClick={() => setTab('parts')}
          >
            Parts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'board'}
            className={tab === 'board' ? 'is-active' : ''}
            onClick={() => setTab('board')}
          >
            Board
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'learn'}
            className={tab === 'learn' ? 'is-active' : ''}
            onClick={() => setTab('learn')}
          >
            Learn
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'play'}
            className={tab === 'play' ? 'is-active' : ''}
            onClick={() => setTab('play')}
          >
            Play
          </button>
        </div>
        {tab === 'parts' &&
          (def && placed.length > 0 ? (
            <button type="button" className="back-btn" onClick={onBack}>
              <Icon name="back" size={14} />
              All parts
            </button>
          ) : (
            <span className="count-pill">{placed.length} parts</span>
          ))}
        {tab === 'board' && (
          <span className="count-pill">
            {board.width} × {board.height} mm
          </span>
        )}
      </div>

      {tab === 'board' && <BoardPanel board={board} onChange={onBoardChange} onReset={onBoardReset} />}
      {tab === 'learn' && <LearnPanel placed={placed} onSelect={onSelect} />}
      {tab === 'play' && <PlayPanel placed={placed} board={board} />}

      {tab === 'parts' && def && (
        <div className="inspector-body">
          <div className="insp-hero" style={{ ['--tone' as string]: def.accent }}>
            <span className="insp-icon">
              <Icon name={def.icon} size={28} />
            </span>
            <div className="insp-title">
              <h3>{def.name}</h3>
              <div className="insp-meta">
                <span className="insp-role">{def.role}</span>
                <span className="tag">{CATEGORIES[def.category]}</span>
              </div>
            </div>
          </div>

          {isPreview && (
            <div className="preview-banner">
              <span>Not on the board yet.</span>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onAddType(def.id)}>
                + Add to board
              </button>
            </div>
          )}

          <div className="insp-section">
            <h4>What it does</h4>
            <p className="insp-function">{def.function}</p>
          </div>

          <div className="insp-section">
            <h4>Key specs</h4>
            <dl className="spec-list">
              {def.specs.map(([label, value]) => (
                <div className="spec-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="insp-connect">
            <Icon name="pins" size={15} />
            <span>{def.connects}</span>
          </div>

          {def.tip && (
            <div className="insp-tip">
              <Icon name="warn" size={14} />
              <span>{def.tip}</span>
            </div>
          )}

          {part && (
            <div className="insp-actions">
              <button type="button" className="btn btn-danger-ghost" onClick={() => onRemove(part.uid)}>
                <Icon name="close" size={14} />
                Remove from board
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'parts' && !def && (
        <div className="inspector-body">
          {placed.length === 0 ? (
            <div className="insp-empty">
              <span className="insp-empty-icon">
                <Icon name="cpu" size={24} />
              </span>
              <h3>No parts yet</h3>
              <p>
                Drag a part from the library onto a socket on the board, or ask the AI builder.
                Select any part to read what it does.
              </p>
            </div>
          ) : (
            <>
              <p className="insp-list-note">
                Every part on this board and what it does. Click one for full specs.
              </p>
              <div className="parts-list">
                {placed.map((p) => {
                  const d = getDef(p.type);
                  if (!d) return null;
                  return (
                    <button
                      key={p.uid}
                      type="button"
                      className="part-row"
                      style={{ ['--tone' as string]: d.accent }}
                      onClick={() => onSelect(p.uid)}
                    >
                      <span className="part-row-icon">
                        <Icon name={d.icon} size={18} />
                      </span>
                      <span className="part-row-body">
                        <span className="part-row-top">
                          <span className="part-row-name">{d.name}</span>
                          <span className="part-row-role">{d.role}</span>
                        </span>
                        <span className="part-row-summary">{d.summary}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
