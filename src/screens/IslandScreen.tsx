// The shared island shell: order card, delivery-run dots, play area (mechanic),
// answer chips, parrot, and the Harbor Arrival overlay. Each island plugs a
// mechanic component into the play area — the chrome never changes.

import { useEffect, useState } from 'react';
import { ISLANDS, SKILLS } from '../engine/skills';
import type { Problem } from '../engine/problems';
import type { RunState } from '../game/useGame';
import { STOPS_PER_RUN } from '../game/useGame';
import type { MasteryEvent } from '../engine/mastery';
import type { ToolId } from '../engine/tools';
import { mechanicFor } from '../islands/mechanicFor';

export type Phase = 'staging' | 'asking' | 'teaching' | 'celebrating' | 'revealed';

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
  onKeepSailing: () => void;
  onBackToChart: () => void;
}

function orderText(p: Problem): string {
  switch (p.skill) {
    case 'equal-groups':
      return `I need ${p.a} crates of ${p.b} coconuts!`;
    case 'arrays':
      return `Stack the deck: ${p.a} rows of ${p.b}!`;
    case 'skip-counting':
      return `Drum us across — count by ${p.b}s!`;
    case 'square-facts':
      return `A square order: ${p.a} × ${p.a}!`;
    case 'mirror':
      return `Flip it! ${p.b} × ${p.a} is the same trip as ${p.a} × ${p.b}.`;
    case 'split':
      return `A big one: ${p.a} × ${p.b} planks. Split it smart!`;
    case 'division':
      return `Share ${p.a * p.b} fairly among ${p.b} customers!`;
    case 'area-model':
      return `Chart a field ${p.a} by ${p.b}!`;
  }
}

function parrotLine(phase: Phase, p: Problem): string {
  switch (phase) {
    case 'staging':
      return 'Load it up, Captain!';
    case 'asking':
      return p.skill === 'skip-counting' ? 'What number comes next?' : 'How many all together?';
    case 'teaching':
      if (p.skill === 'skip-counting')
        return `Every hop adds ${p.b}. What's ${p.sequence?.[p.sequence.length - 1]} + ${p.b}?`;
      if (p.skill === 'split') return 'See the two piles? Add their prices together!';
      if (p.skill === 'mirror')
        return 'Turned on its side it holds just the same — climb the counts!';
      return `Count the groups with me — ${Array.from(
        { length: Math.min(p.a, 4) },
        (_, i) => (i + 1) * p.b,
      ).join(', ')}…`;
    case 'celebrating':
      return `${p.a} × ${p.b} = ${p.answer}. Delivered!`;
    case 'revealed':
      return `It was ${p.answer}. We'll get the next one!`;
  }
}

export function IslandScreen({ run, onStopComplete, onKeepSailing, onBackToChart }: Props) {
  const island = ISLANDS[run.islandId];
  const problem = run.problem;
  const [phase, setPhase] = useState<Phase>('staging');
  const [wrongOnce, setWrongOnce] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  // New stop → reset the local lifecycle.
  useEffect(() => {
    setPhase('staging');
    setWrongOnce(false);
    setPicked(null);
  }, [run.stopIndex, run.islandId]);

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
      activeTool={null} // the tool-rack ticket supplies the live selection
      onStagingDone={() => setPhase('asking')}
    />
  );

  return (
    <div className={`island-screen island-screen--${run.islandId}`}>
      <header className="island-header">
        <button className="btn-chunk btn-chunk--ghost island-chart-btn" onClick={onBackToChart}>
          Chart
        </button>

        <div className="order-card paper-card tilt-r" key={run.stopIndex}>
          <span className="order-from">{island.customer} asks:</span>
          <strong className="order-text">{orderText(problem)}</strong>
        </div>

        <div className="delivery-dots" aria-label={`Delivery ${run.stopIndex + 1} of ${STOPS_PER_RUN}`}>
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
        <div className="parrot-corner">
          <img
            src="/img/parrot-idle@2x.png"
            alt=""
            width={150}
            className={phase === 'celebrating' ? 'wiggle' : phase === 'staging' ? 'bob' : ''}
          />
          <div className="parrot-bubble paper-card">{parrotLine(phase, problem)}</div>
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
            Try again!
          </button>
        )}
      </footer>

      {run.arrived && (
        <HarborArrival
          run={run}
          islandName={island.name}
          onKeepSailing={onKeepSailing}
          onBackToChart={onBackToChart}
        />
      )}
    </div>
  );
}

/* ---------- Harbor Arrival: the end-of-run growth report ---------- */

function eventLine(e: MasteryEvent): { text: string; kind: 'up' | 'down' | 'gold' } | null {
  switch (e.type) {
    case 'tier-up':
      return { text: `${SKILLS[e.skill].name} grew stronger ▲`, kind: 'up' };
    case 'recheck-armed':
      return { text: `${SKILLS[e.skill].name} — one more check coming…`, kind: 'up' };
    case 'mastered':
      return { text: `${SKILLS[e.skill].name} WOKE UP!`, kind: 'gold' };
    case 'unlocked':
      return { text: `New waters open: ${SKILLS[e.skill].name}`, kind: 'up' };
    case 'tier-down':
    case 'drop-back':
      return { text: `${SKILLS[e.skill].name} needs supplies — we'll circle back`, kind: 'down' };
    case 'demoted':
      return { text: `${SKILLS[e.skill].name} got rusty — quick polish soon`, kind: 'down' };
    default:
      return null;
  }
}

function HarborArrival({
  run,
  islandName,
  onKeepSailing,
  onBackToChart,
}: {
  run: RunState;
  islandName: string;
  onKeepSailing: () => void;
  onBackToChart: () => void;
}) {
  const delivered = run.results.filter(Boolean).length;
  const lines = run.events.map(eventLine).filter((l): l is NonNullable<typeof l> => l !== null);
  const woke = lines.some((l) => l.kind === 'gold');

  return (
    <div className="arrival-scrim">
      <div className={`arrival-card paper-card pop-in ${woke ? 'mastery-glow' : ''}`}>
        <h2 className="arrival-title">Harbor Arrival</h2>
        <p className="arrival-sub">
          {delivered} of {run.results.length} first-try deliveries at {islandName}
        </p>
        <div className="arrival-dots">
          {run.results.map((r, i) => (
            <span key={i} className={`delivery-dot ${r ? 'delivery-dot--done' : 'delivery-dot--retry'}`} />
          ))}
        </div>
        <ul className="arrival-growth">
          {lines.length === 0 && <li className="arrival-line arrival-line--up">Steady sailing — the streak builds!</li>}
          {lines.map((l, i) => (
            <li key={i} className={`arrival-line arrival-line--${l.kind}`}>
              {l.text}
            </li>
          ))}
        </ul>
        <div className="arrival-actions">
          <button className="btn-chunk" onClick={onKeepSailing}>
            Keep sailing!
          </button>
          <button className="btn-chunk btn-chunk--ghost" onClick={onBackToChart}>
            Back to Chart
          </button>
        </div>
      </div>
    </div>
  );
}
