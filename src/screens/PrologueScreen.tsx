// A skippable, one-time narrative beat shown right after a new captain sets
// sail (ticket #32) — see STORY.md "Stated in-product". Steps through
// PREMISE_BEATS one at a time, then closes on GOAL and WHOS_WHO_ENTRIES.
// Every step can be skipped straight to the Chart: this is exposition, not a
// tutorial gate (STORY.md §4's "no title, no tutorial, no login" still holds
// for the mechanics — this only ever precedes them, never blocks them).

import { useState } from 'react';
import { GoalAndWhosWho } from './GoalAndWhosWho';
import {
  PREMISE_BEATS,
  PROLOGUE_NEXT_BUTTON,
  PROLOGUE_SET_SAIL_BUTTON,
  PROLOGUE_SKIP_BUTTON,
} from '../content/narrator';

interface Props {
  onDone: () => void;
}

const STEP_COUNT = PREMISE_BEATS.length + 1;

export function PrologueScreen({ onDone }: Props) {
  const [step, setStep] = useState(0);
  const closing = step === PREMISE_BEATS.length;

  return (
    <div className="prologue-screen">
      <div className="title-waves" aria-hidden />

      <div className="prologue-card paper-card pop-in" key={step}>
        {closing ? (
          <GoalAndWhosWho />
        ) : (
          <p className="prologue-beat">
            {PREMISE_BEATS[step].speaker && <span className="notice-label">{PREMISE_BEATS[step].speaker}</span>}
            {PREMISE_BEATS[step].text}
          </p>
        )}

        <div className="delivery-dots" aria-label={`Beat ${step + 1} of ${STEP_COUNT}`}>
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <span
              key={i}
              className={`delivery-dot ${i < step ? 'delivery-dot--done' : i === step ? 'delivery-dot--current' : ''}`}
            />
          ))}
        </div>

        <div className="prologue-actions">
          {!closing && (
            <button className="btn-chunk btn-chunk--ghost" onClick={onDone}>
              {PROLOGUE_SKIP_BUTTON}
            </button>
          )}
          <button
            className="btn-chunk btn-chunk--teal"
            onClick={() => (closing ? onDone() : setStep(step + 1))}
          >
            {closing ? PROLOGUE_SET_SAIL_BUTTON : PROLOGUE_NEXT_BUTTON}
          </button>
        </div>
      </div>
    </div>
  );
}
