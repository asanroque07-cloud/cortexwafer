import { CATEGORIES, CATEGORY_ORDER, searchAllComponents } from '../data/catalog';
import type { ComponentDef } from '../types';
import { Icon } from './Icon';

interface PaletteProps {
  query: string;
  onQueryChange: (value: string) => void;
  onAdd: (type: string) => void;
  onDragType: (type: string | null) => void;
}

const DRAG_MIME = 'application/x-circuit-part';

export function Palette({ query, onQueryChange, onAdd, onDragType }: PaletteProps) {
  const items = searchAllComponents(query);
  const grouped = CATEGORY_ORDER.map((cat) => ({
    cat,
    items: items.filter((c) => c.category === cat),
  })).filter((g) => g.items.length > 0);

  function handleDragStart(event: React.DragEvent<HTMLButtonElement>, def: ComponentDef) {
    event.dataTransfer.setData(DRAG_MIME, def.id);
    event.dataTransfer.setData('text/plain', def.id);
    event.dataTransfer.effectAllowed = 'copy';
    onDragType(def.id);
  }

  return (
    <aside className="palette" aria-label="Parts library">
      <div className="palette-head">
        <div className="panel-title-row">
          <span className="panel-kicker">PARTS</span>
          <h2>Parts Library</h2>
          <span className="count-pill">{items.length}</span>
        </div>
        <label className="search-box">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search parts…"
            aria-label="Search parts"
          />
        </label>
        <p className="palette-hint">Drag any part onto the board, or click it to add. Mix parts freely to make any kind of hardware.</p>
      </div>

      <div className="palette-list">
        {grouped.length === 0 && (
          <div className="palette-empty">
            <Icon name="search" size={22} />
            <p>No part matches “{query}”.</p>
            <button type="button" className="link-btn" onClick={() => onQueryChange('')}>
              Clear search
            </button>
          </div>
        )}
        {grouped.map((group) => (
          <section key={group.cat} className="palette-section">
            <h3 className="palette-cat">
              {CATEGORIES[group.cat]}
              <span>{group.items.length}</span>
            </h3>
            <div className="palette-grid">
              {group.items.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  className="palette-item"
                  draggable
                  onDragStart={(e) => handleDragStart(e, def)}
                  onDragEnd={() => onDragType(null)}
                  onClick={() => onAdd(def.id)}
                  title={`${def.name} — drag onto the board or click to add`}
                  style={{ ['--tone' as string]: def.accent }}
                >
                  <span className="palette-icon">
                    <Icon name={def.icon} size={20} />
                  </span>
                  <span className="palette-text">
                    <span className="palette-name">{def.name}</span>
                    <span className="palette-role">{def.role}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
