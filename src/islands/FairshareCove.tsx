// Fairshare Cove: division as missing factor. A heap of loose crates waits on
// the dock; the kid deals it out to the waiting customers one ROUND at a
// time — a single tap lands one crate in every tray at once, which is what
// makes the deal fair by construction (there is no action that favours one
// customer over another). Rows dealt so far stack up as countable trays; when
// the heap empties, the chips ask "how many did each customer get?" — the
// missing factor the whole staging just walked the kid through counting.
//
// Every rule lives in fairshare.ts (pure); this file renders the view model.
// The Back-Spyglass tool (UX_SPEC §6.2) reuses this same staging rather than
// reimplementing it: holding the tool deals every round but the last one at
// once — the same "reveal the run-up, leave the goal hidden" shape as
// Rhythm Reef's Skip-Drum — so the missing factor stays the one thing the
// child still has to find by dealing that final round themselves.

import { useEffect, useRef, useState } from 'react';
import type { MechanicProps } from '../screens/IslandScreen';
import { toolApplies } from '../engine/tools';
import { coveView, dealRound, initialDeal, stagingDone, totalRounds, type DealState } from './fairshare';

const HANDOFF_MS = 650; // let the last row's pop-in land before the chips arrive

export function FairshareCove({ problem, phase, activeTool, onStagingDone }: MechanicProps) {
  const [state, setState] = useState<DealState>(initialDeal);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const toolActive = activeTool !== null && toolApplies(activeTool, problem.skill);
  // A held tool that can't help here is inert — a small shake, nothing else (UX_SPEC §6.5).
  const toolInert = activeTool !== null && !toolActive;

  useEffect(() => {
    setState(initialDeal);
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, [problem]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const deal = () => {
    if (phase !== 'staging' || stagingDone(problem, state)) return;
    const next = dealRound(problem, state);
    setState(next);
    if (stagingDone(problem, next)) timers.current.push(setTimeout(onStagingDone, HANDOFF_MS));
  };

  // Back-Spyglass never produces the final answer (ADR-0007): it deals every
  // round but the last one, so the missing factor is still the one round the
  // child has to deal — and tap for — themselves.
  const roundsBeforeLast = Math.max(0, totalRounds(problem) - 1);

  useEffect(() => {
    if (phase === 'staging' && toolActive && state.dealt < roundsBeforeLast) {
      setState({ dealt: roundsBeforeLast });
    }
  }, [phase, toolActive, state, roundsBeforeLast]);

  // The rendered view jumps to "one round left" instantly while the tool
  // holds the order — it does not wait for the effect above to land the
  // state update, so there is never a frame where the heap looks un-dealt
  // with the tool held.
  const displayState: DealState =
    toolActive && state.dealt < roundsBeforeLast ? { dealt: roundsBeforeLast } : state;
  const view = coveView(problem, displayState, phase);

  return (
    <div className={`cove-play ${toolInert ? 'shake' : ''}`}>
      {view.dealActive && (
        <div className="harbor-hint">Tap to deal a round — one to every customer!</div>
      )}

      <div className="cove-heap" role="group" aria-label={`${view.heap} crates left in the heap`}>
        {Array.from({ length: view.heap }, (_, i) => (
          <span key={i} className="cove-crate" />
        ))}
      </div>

      <button
        className={`cove-deal-btn ${view.dealActive ? 'wiggle' : ''}`}
        onClick={deal}
        disabled={!view.dealActive}
        aria-label="Deal a round"
      >
        <ClawSvg />
      </button>

      <div className="cove-deck">
        <div className="cove-trays" role="group" aria-label={`${view.customers} customers waiting`}>
          {Array.from({ length: view.customers }, (_, c) => (
            <span key={c} className="cove-tray" />
          ))}
        </div>
        {Array.from({ length: view.dealt }, (_, r) => (
          <div key={r} className="cove-row pop-in" style={{ animationDelay: `${r * 90}ms` }}>
            {view.roundLabels && (
              <span className="cove-round-label paper-card">{view.roundLabels[r]}</span>
            )}
            <div className="cove-row-crates">
              {Array.from({ length: view.customers }, (_, c) => (
                <span key={c} className="cove-crate cove-crate--tray" />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="harbor-tally paper-card paper-card--parchment">{view.tally}</div>
    </div>
  );
}

function ClawSvg() {
  return (
    <svg viewBox="0 0 100 100" width={90} height={90} aria-hidden>
      <ellipse cx="50" cy="58" rx="34" ry="30" fill="#ff6b57" stroke="#3a2e2a" strokeWidth="4" />
      <path
        d="M22 50 Q10 34 18 18 Q28 26 30 42 Z"
        fill="#ff6b57"
        stroke="#3a2e2a"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M78 50 Q90 34 82 18 Q72 26 70 42 Z"
        fill="#ff6b57"
        stroke="#3a2e2a"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="54" r="5" fill="#3a2e2a" />
      <circle cx="60" cy="54" r="5" fill="#3a2e2a" />
    </svg>
  );
}
