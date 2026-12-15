import { useEffect, useRef, useState } from 'react';
import { simulateDesign, type PlayOutcome, type PlayResult } from '../lib/simulate';
import type { BoardConfig, PlacedComponent } from '../types';
import { Icon } from './Icon';

interface PlayPanelProps {
  placed: PlacedComponent[];
  board: BoardConfig;
}

const RESULT_META: Record<PlayResult, { icon: string; label: string }> = {
  success: { icon: 'check', label: 'Success' },
  error: { icon: 'warn', label: 'Error' },
  short: { icon: 'power', label: 'Short circuit' },
  destroyed: { icon: 'close', label: 'Destroyed' },
};

export function PlayPanel({ placed, board }: PlayPanelProps) {
  const [outcome, setOutcome] = useState<PlayOutcome | null>(null);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  }

  useEffect(() => clearTimers, []);

  useEffect(() => {
    clearTimers();
    setRunning(false);
    setOutcome(null);
    setShown(0);
  }, [placed]);

  function run() {
    clearTimers();
    const next = simulateDesign(placed, board);
    setOutcome(next);
    setShown(0);
    setRunning(true);
    next.steps.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setShown(i + 1), 550 * (i + 1)));
    });
    timers.current.push(
      window.setTimeout(() => setRunning(false), 550 * next.steps.length + 350),
    );
  }

  if (placed.length === 0) {
    return (
      <div className="inspector-body">
        <div className="insp-empty">
          <span className="insp-empty-icon">
            <Icon name="power" size={24} />
          </span>
          <h3>Nothing to test yet</h3>
          <p>
            Add parts to the board, then press Play. The test shows if the build works, has an
            error, makes a short circuit or burns out.
          </p>
        </div>
      </div>
    );
  }

  const finished = Boolean(outcome) && !running;

  return (
    <div className="inspector-body">
      <p className="play-intro">
        Press Play to test the build. Power runs first, then start-up, then the parts do their work.
      </p>
      <button type="button" className="btn btn-primary play-btn" onClick={run} disabled={running}>
        <Icon name="power" size={15} />
        {running ? 'Testing…' : outcome ? 'Play again' : 'Play'}
      </button>

      {outcome && (
        <ol className="play-steps">
          {outcome.steps.slice(0, shown).map((step, i) => (
            <li key={`${step.label}-${i}`} className={`play-step is-${step.status}`}>
              <span className="play-step-icon">
                <Icon
                  name={step.status === 'ok' ? 'check' : step.status === 'fail' ? 'missing' : 'warn'}
                  size={14}
                />
              </span>
              <span className="play-step-body">
                <span className="play-step-label">{step.label}</span>
                <span className="play-step-detail">{step.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      {finished && outcome && (
        <div className={`play-result is-${outcome.result}`} role="status">
          <div className="play-result-head">
            <span className="play-result-icon">
              <Icon name={RESULT_META[outcome.result].icon} size={18} />
            </span>
            <span className="play-result-badge">{RESULT_META[outcome.result].label}</span>
          </div>
          <h3>{outcome.title}</h3>
          <p>{outcome.message}</p>
          {outcome.fix && (
            <p className="play-result-fix">
              <strong>Fix:</strong> {outcome.fix}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
