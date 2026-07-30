// The shared island shell: order card, delivery-run dots, play area (mechanic),
// answer chips, parrot, and the Orders Cleared overlay. Each island plugs a
// mechanic component into the play area — the chrome never changes.

import { useEffect, useState } from 'react';
import { ISLANDS } from '../engine/skills';
import type { Problem } from '../engine/problems';
import type { RunState } from '../game/useGame';
import { STOPS_PER_RUN } from '../game/useGame';
import type { ToolId } from '../engine/tools';
import { mechanicFor } from '../islands/mechanicFor';
import { IslandBackdrop } from '../islands/IslandBackdrop';
import {
  type Phase,
  orderLine,
  parrotLine,
  growthReport,
  deliveryProgressLabel,
  arrivalSummary,
  bottleAttribution,
  CHART_BUTTON,
  RETRY_BUTTON,
  ORDERS_CLEARED_TITLE,
  LOAD_UP_AGAIN_BUTTON,
  BACK_TO_CHART_BUTTON,
  STEADY_SAILING_LINE,
  TALLYMAN_LABEL,
  BOTTLE_LABEL,
} from '../content/narrator';

export type { Phase };

// Non-relitigable — ADR-0008. Identical in every ticket that touches a mechanic.
export interface MechanicProps {
  problem: Problem;
  phase: 'staging' | 'asking' | 'teaching' | 'celebrating' | 'revealed';
  activeTool: ToolId | null;
  onStagingDone: () => void;
}

interface Props {
  run: RunState;
  onStopComplete: (firstTry: boolean) => void;
  onLoadUpAgain: () => void;
  onBackToChart: () => void;
}

// The Tallyman memo is a gull-drop, not a fixture (ticket #26): it lands once
// on island entry, holds long enough to read, then leaves — rather than
// sitting parked under the order card for the whole run.
const MEMO_HOLD_MS = 3200;
// Must match `.memo-card--leaving`'s `gull-drop-out` duration (screens.css) —
// this is what gates the class staying on long enough for that animation to
// finish before the card unmounts.
const MEMO_EXIT_MS = 450;

type MemoPhase = 'in' | 'out' | 'gone';

export function IslandScreen({ run, onStopComplete, onLoadUpAgain, onBackToChart }: Props) {
  const island = ISLANDS[run.islandId];
  const problem = run.problem;
  const [phase, setPhase] = useState<Phase>('staging');
  const [wrongOnce, setWrongOnce] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  // Lazy-initialized so a fresh mount (including SSR) already shows the memo
  // on the run's first stop, without waiting on an effect to land.
  const [memoPhase, setMemoPhase] = useState<MemoPhase>(() =>
    run.stopIndex === 0 && run.tallymanMemo ? 'in' : 'gone',
  );

  // New stop → reset the local lifecycle.
  useEffect(() => {
    setPhase('staging');
    setWrongOnce(false);
    setPicked(null);
  }, [run.stopIndex, run.islandId]);

  // The memo only ever appears on the run's first stop (UX_SPEC §7 — "same
  // island, same memo" is chosen once on entry); every later stop, it's gone.
  useEffect(() => {
    if (run.stopIndex !== 0 || !run.tallymanMemo) {
      setMemoPhase('gone');
      return;
    }
    setMemoPhase('in');
    const toOut = setTimeout(() => setMemoPhase('out'), MEMO_HOLD_MS);
    const toGone = setTimeout(() => setMemoPhase('gone'), MEMO_HOLD_MS + MEMO_EXIT_MS);
    return () => {
      clearTimeout(toOut);
      clearTimeout(toGone);
    };
  }, [run.stopIndex, run.islandId, run.tallymanMemo]);

  // Silent during staging (narrator.ts) — the mechanic's own hint carries the
  // instruction there, so an empty bubble renders nothing rather than an
  // empty speech balloon.
  const parrotText = parrotLine(phase, problem);

  const choose = (n: number) => {
    if (phase !== 'asking') return;
    setPicked(n);
    if (n === problem.answer) {
      setPhase('celebrating');
      setTimeout(() => onStopComplete(!wrongOnce), 1400);
    } else if (!wrongOnce) {
      setWrongOnce(true);
      setPhase('teaching');
    } else {
      setPhase('revealed');
      setTimeout(() => onStopComplete(false), 2200);
    }
  };

  // Mechanic routes by SKILL, not island — spiral review can serve any skill
  // anywhere, and each skill has one physical staging that teaches it.
  const Mechanic = mechanicFor(problem.skill);
  const mechanic = (
    <Mechanic
      problem={problem}
      phase={phase}
      activeTool={null}
      onStagingDone={() => setPhase('asking')}
    />
  );

  return (
    <div className="island-screen">
      <div className="island-backdrop">
        <IslandBackdrop id={run.islandId} />
      </div>

      <header className="island-header">
        <button className="btn-chunk btn-chunk--ghost island-chart-btn" onClick={onBackToChart}>
          {CHART_BUTTON}
        </button>

        <div className="order-group">
          <div className="order-card paper-card tilt-r" key={run.stopIndex}>
            <span className="order-from">{island.customer}</span>
            <strong className="order-text">{orderLine(problem, island)}</strong>
          </div>

          {run.tallymanMemo && memoPhase !== 'gone' && (
            <div
              className={`memo-card notice-card paper-card paper-card--parchment tilt-l ${
                memoPhase === 'out' ? 'memo-card--leaving' : 'memo-card--dropping'
              }`}
            >
              <span className="notice-label">{TALLYMAN_LABEL}</span>
              <p className="notice-text">{run.tallymanMemo}</p>
            </div>
          )}
        </div>

        <div
          className="delivery-dots"
          aria-label={deliveryProgressLabel(run.stopIndex + 1, STOPS_PER_RUN)}
        >
          {Array.from({ length: STOPS_PER_RUN }, (_, i) => (
            <span
              key={i}
              className={`delivery-dot ${
                i < run.results.length
                  ? run.results[i]
                    ? 'delivery-dot--done'
                    : 'delivery-dot--retry'
                  : i === run.stopIndex
                    ? 'delivery-dot--current'
                    : ''
              }`}
            />
          ))}
        </div>
      </header>

      <main className="island-play">{mechanic}</main>

      <footer className="island-footer">
        <div className={`parrot-corner ${phase === 'staging' ? 'bob' : ''}`}>
          <img
            src="/img/parrot-idle@2x.png"
            alt=""
            width={150}
            className={phase === 'celebrating' ? 'wiggle' : ''}
          />
          {parrotText && <div className="parrot-bubble paper-card">{parrotText}</div>}
        </div>

        {(phase === 'asking' || phase === 'celebrating' || phase === 'revealed') && (
          <div className="answer-chips pop-in">
            {problem.choices.map((n) => (
              <button
                key={n}
                className={`chip-answer ${
                  (phase === 'celebrating' || phase === 'revealed') && n === problem.answer
                    ? 'chip-answer--right'
                    : picked === n && n !== problem.answer
                      ? 'chip-answer--wrong'
                      : ''
                } ${phase === 'revealed' && n === problem.answer ? 'pop-in' : ''}`}
                onClick={() => choose(n)}
              >
                {n}
              </button>
            ))}
          </div>
        )}

        {phase === 'teaching' && (
          <button className="btn-chunk btn-chunk--teal pop-in" onClick={() => setPhase('asking')}>
            {RETRY_BUTTON}
          </button>
        )}
      </footer>

      {run.arrived && (
        <OrdersCleared
          run={run}
          islandName={island.name}
          onLoadUpAgain={onLoadUpAgain}
          onBackToChart={onBackToChart}
        />
      )}
    </div>
  );
}

/* ---------- Orders Cleared: the end-of-run growth report ---------- */

function OrdersCleared({
  run,
  islandName,
  onLoadUpAgain,
  onBackToChart,
}: {
  run: RunState;
  islandName: string;
  onLoadUpAgain: () => void;
  onBackToChart: () => void;
}) {
  const delivered = run.results.filter(Boolean).length;
  const lines = growthReport(run.events, run.islandId);
  const woke = lines.some((l) => l.kind === 'gold');

  return (
    <div className="arrival-scrim">
      <div className={`arrival-card paper-card pop-in ${woke ? 'mastery-glow' : ''}`}>
        <h2 className="arrival-title">{ORDERS_CLEARED_TITLE}</h2>
        <p className="arrival-sub">{arrivalSummary(delivered, run.results.length, islandName)}</p>
        <div className="arrival-dots">
          {run.results.map((r, i) => (
            <span key={i} className={`delivery-dot ${r ? 'delivery-dot--done' : 'delivery-dot--retry'}`} />
          ))}
        </div>
        <ul className="arrival-growth">
          {lines.length === 0 && <li className="arrival-line arrival-line--up">{STEADY_SAILING_LINE}</li>}
          {lines.map((l, i) => (
            <li key={i} className={`arrival-line arrival-line--${l.kind}`}>
              {l.text}
            </li>
          ))}
        </ul>
        {run.bottleChapter && (
          <div className="bottle-card notice-card paper-card paper-card--parchment tilt-l">
            <span className="notice-label">{BOTTLE_LABEL}</span>
            <p className="notice-text">{run.bottleChapter.text}</p>
            <span className="bottle-signature">{bottleAttribution(run.bottleChapter)}</span>
          </div>
        )}
        <div className="arrival-actions">
          <button className="btn-chunk" onClick={onLoadUpAgain}>
            {LOAD_UP_AGAIN_BUTTON}
          </button>
          <button className="btn-chunk btn-chunk--ghost" onClick={onBackToChart}>
            {BACK_TO_CHART_BUTTON}
          </button>
        </div>
      </div>
    </div>
  );
}
