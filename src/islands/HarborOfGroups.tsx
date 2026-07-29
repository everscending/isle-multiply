// Harbor of Groups: the player physically BUILDS the multiplication before
// answering it. Equal-groups orders load crates one group at a time; array
// orders stack the deck row by row. The staging is the pedagogy: every tap
// is "one more group of b". Crate-Grid (UX_SPEC §6.2) snaps that whole build
// into place at once, laid out as an array — the tool's job is the staging,
// never the answer (ADR-0007).

import { useEffect, useRef, useState } from 'react';
import type { MechanicProps } from '../screens/IslandScreen';
import { toolApplies } from '../engine/tools';
import { harborItemSize } from './harborRowLayout';

export function HarborOfGroups({ problem, phase, activeTool, onStagingDone }: MechanicProps) {
  const [filled, setFilled] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const toolActive = activeTool !== null && toolApplies(activeTool, problem.skill);
  // A held tool that can't help here is inert — a small shake, nothing else (UX_SPEC §6.5).
  const toolInert = activeTool !== null && !toolActive;
  // Square facts stage as equal rows — a square IS an array with matching sides.
  const isArray = toolActive || problem.skill === 'arrays' || problem.skill === 'square-facts';
  const groups = problem.a;
  const per = problem.b;
  // The row stack wraps into a fixed 2-rows-per-column grid (screens.css) and
  // shrinks the item size only as much as the largest reachable order needs,
  // so it always clears the tool rack/answer chips below it (ticket #18).
  const itemSize = isArray ? harborItemSize(groups, per) : 34;
  // While the tool holds the order, it's already fully built — no waiting on taps.
  const displayFilled = toolActive ? groups : filled;

  useEffect(() => setFilled(0), [problem]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Crate-Grid: snap the whole order into the array at once.
  useEffect(() => {
    if (phase === 'staging' && toolActive && filled < groups) {
      setFilled(groups);
      timers.current.push(setTimeout(onStagingDone, 550));
    }
  }, [phase, toolActive, filled, groups, onStagingDone]);

  const fillNext = (i: number) => {
    if (phase !== 'staging' || toolActive || i !== filled) return;
    const n = filled + 1;
    setFilled(n);
    if (n >= groups) timers.current.push(setTimeout(onStagingDone, 550));
  };

  return (
    <div className={`harbor-play ${isArray ? 'harbor-play--array' : ''} ${toolInert ? 'shake' : ''}`}>
      {phase === 'staging' && !toolActive && (
        <div className="harbor-hint">
          {isArray
            ? `Tap each row to stack it — ${groups} rows of ${per}`
            : `Tap each crate to pack it — ${groups} crates of ${per}`}
        </div>
      )}

      <div className={`harbor-groups ${isArray ? 'harbor-groups--rows' : ''}`}>
        {Array.from({ length: groups }, (_, i) => {
          const isFilled = i < displayFilled;
          const isNext = phase === 'staging' && !toolActive && i === filled;
          return (
            <button
              key={i}
              className={`harbor-crate ${isArray ? 'harbor-crate--row' : ''} ${
                isFilled ? 'harbor-crate--filled' : ''
              } ${isNext ? 'harbor-crate--next wiggle' : ''}`}
              onClick={() => fillNext(i)}
              disabled={!isNext}
              aria-label={isFilled ? `Group ${i + 1}: ${per} loaded` : `Load group ${i + 1}`}
            >
              <span className={`harbor-slots ${isArray ? 'harbor-slots--row' : ''}`} data-per={per}>
                {Array.from({ length: per }, (_, j) => (
                  <img
                    key={j}
                    src="/img/cargo-coconut.png"
                    alt=""
                    width={itemSize}
                    className={isFilled ? 'pop-in' : 'harbor-item--empty'}
                    style={{ animationDelay: `${j * 45}ms` }}
                  />
                ))}
              </span>
              {/* Teaching: the running total ABOVE each group — count 6, 12, 18… */}
              {phase === 'teaching' && isFilled && (
                <span className="harbor-count paper-card pop-in" style={{ animationDelay: `${i * 350}ms` }}>
                  {(i + 1) * per}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="harbor-tally paper-card paper-card--parchment">
        {displayFilled} × {per} {phase !== 'staging' && <span>= ?</span>}
      </div>
    </div>
  );
}
