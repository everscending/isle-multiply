// Harbor of Groups: the player physically BUILDS the multiplication before
// answering it. Equal-groups orders load crates one group at a time; array
// orders stack the deck row by row. The staging is the pedagogy: every tap
// is "one more group of b".

import { useEffect, useState } from 'react';
import type { MechanicProps } from '../screens/IslandScreen';

export function HarborOfGroups({ problem, phase, onStagingDone }: MechanicProps) {
  const [filled, setFilled] = useState(0);
  // Square facts stage as equal rows — a square IS an array with matching sides.
  const isArray = problem.skill === 'arrays' || problem.skill === 'square-facts';
  const groups = problem.a;
  const per = problem.b;

  useEffect(() => setFilled(0), [problem]);

  const fillNext = (i: number) => {
    if (phase !== 'staging' || i !== filled) return;
    const n = filled + 1;
    setFilled(n);
    if (n >= groups) setTimeout(onStagingDone, 550);
  };

  return (
    <div className={`harbor-play ${isArray ? 'harbor-play--array' : ''}`}>
      {phase === 'staging' && (
        <div className="harbor-hint">
          {isArray
            ? `Tap each row to stack it — ${groups} rows of ${per}`
            : `Tap each crate to pack it — ${groups} crates of ${per}`}
        </div>
      )}

      <div className={`harbor-groups ${isArray ? 'harbor-groups--rows' : ''}`}>
        {Array.from({ length: groups }, (_, i) => {
          const isFilled = i < filled;
          const isNext = phase === 'staging' && i === filled;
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
                    width={isArray ? 30 : 34}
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
        {filled} × {per} {phase !== 'staging' && <span>= ?</span>}
      </div>
    </div>
  );
}
