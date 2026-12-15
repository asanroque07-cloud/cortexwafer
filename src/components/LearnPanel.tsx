import { buildWalkthrough } from '../lib/learn';
import type { PlacedComponent } from '../types';
import { Icon } from './Icon';

interface LearnPanelProps {
  placed: PlacedComponent[];
  onSelect: (uid: string) => void;
}

export function LearnPanel({ placed, onSelect }: LearnPanelProps) {
  const walk = buildWalkthrough(placed.map((p) => p.type));

  if (walk.total === 0) {
    return (
      <div className="inspector-body">
        <div className="insp-empty">
          <span className="insp-empty-icon">
            <Icon name="box" size={24} />
          </span>
          <h3>Nothing to learn yet</h3>
          <p>
            Add parts to the board. Then this tab shows the process of your build: how power, control,
            inputs and outputs work together, and what each part does.
          </p>
        </div>
      </div>
    );
  }

  const firstUid = (typeId: string) => placed.find((p) => p.type === typeId)?.uid;

  return (
    <div className="inspector-body">
      <p className="learn-summary">{walk.summary}</p>

      {walk.sections.map((section) => (
        <section key={section.id} className="learn-section">
          <div className="learn-section-head">
            <h4>{section.title}</h4>
            <p className="learn-lead">{section.lead}</p>
          </div>
          <div className="learn-steps">
            {section.steps.map((step) => (
              <button
                key={step.id}
                type="button"
                className="learn-step"
                style={{ ['--tone' as string]: step.accent }}
                onClick={() => {
                  const uid = firstUid(step.id);
                  if (uid) onSelect(uid);
                }}
                title="Click to open this part in the inspector"
              >
                <span className="learn-step-icon">
                  <Icon name={step.icon} size={18} />
                </span>
                <span className="learn-step-body">
                  <span className="learn-step-top">
                    <span className="learn-step-name">
                      {step.name}
                      {step.count > 1 ? <em className="learn-count"> x{step.count}</em> : null}
                    </span>
                    <span className="learn-step-role">{step.role}</span>
                  </span>
                  <span className="learn-step-text">{step.text}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
