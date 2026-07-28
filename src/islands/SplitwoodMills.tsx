// Splitwood Mills: the keystone. A too-big order stages as one long stack of
// timber with anchor marks at the ×5/×10 gaps; the kid drags the saw anywhere
// and cuts, each pile prices itself with its own smaller fact, and the piles
// slide back together before the shell brings the chips out. The distributive
// property, performed. `mirror` orders stage here too: the same stack turns
// 90° and is visibly the same amount — commutativity as a picture.
//
// Every rule lives in splitwood.ts (pure); this file renders the view model
// and runs the animation clock. `activeTool` is accepted and ignored — the
// Splitter's behaviour lands with the tool-rack ticket (ADR-0008).

import { useEffect, useRef, useState } from 'react';
import type { MechanicProps } from '../screens/IslandScreen';
import {
  cut,
  defaultAnchor,
  mirrorView,
  rejoin,
  splitView,
  stagingDone,
  type CutState,
} from './splitwood';

const PRICE_PAUSE_MS = 1800; // time to read the two pile prices
const REJOIN_MS = 700; // slide back together, then hand off to the shell
const TURN_MS = 1500; // the mirror stack's quarter turn, plus a beat to see it

export function SplitwoodMills(props: MechanicProps) {
  return props.problem.skill === 'mirror' ? <MirrorStage {...props} /> : <SplitStage {...props} />;
}

/* ---------- the Split: saw, price, rejoin ---------- */

function SplitStage({ problem, phase, onStagingDone }: MechanicProps) {
  const [state, setState] = useState<CutState>({ kind: 'uncut' });
  const [sawGap, setSawGap] = useState(() => defaultAnchor(problem.b));
  const [dragging, setDragging] = useState(false);
  const stackRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    setState({ kind: 'uncut' });
    setSawGap(defaultAnchor(problem.b));
    setDragging(false);
  }, [problem]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const saw = (at: number) => {
    if (phase !== 'staging') return;
    setState((s) => {
      const next = cut(s, problem.b, at);
      if (next !== s) {
        timers.current.push(setTimeout(() => setState((s2) => rejoin(s2)), PRICE_PAUSE_MS));
      }
      return next;
    });
  };

  // The handoff is gated on stagingDone — the piles having rejoined — never
  // on the cut itself.
  useEffect(() => {
    if (phase === 'staging' && stagingDone(state)) {
      timers.current.push(setTimeout(onStagingDone, REJOIN_MS));
    }
  }, [state, phase, onStagingDone]);

  const gapFromX = (clientX: number): number => {
    const el = stackRef.current;
    if (!el) return sawGap;
    const r = el.getBoundingClientRect();
    const g = Math.round(((clientX - r.left) / r.width) * problem.b);
    return Math.min(problem.b - 1, Math.max(1, g));
  };

  const view = splitView(problem, state, phase);
  const pct = (g: number) => `${(g / problem.b) * 100}%`;

  return (
    <div className="mill-play">
      {view.sawActive && (
        <div className="harbor-hint">Drag the saw and cut — the flags mark the easy spots!</div>
      )}

      <div className="mill-bench">
        {view.sawActive && (
          <div className="mill-saw-row">
            {view.gaps.map((g) => (
              <button
                key={g}
                className="mill-notch"
                style={{ left: pct(g) }}
                onClick={() => {
                  setSawGap(g);
                  saw(g);
                }}
                aria-label={`Cut after ${g}`}
              />
            ))}
            <div
              className={`mill-saw ${dragging ? 'mill-saw--held' : 'bob'}`}
              style={{ left: pct(sawGap) }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
              }}
              onPointerMove={(e) => dragging && setSawGap(gapFromX(e.clientX))}
              onPointerUp={() => {
                if (dragging) {
                  setDragging(false);
                  saw(sawGap);
                }
              }}
              role="slider"
              aria-label="Saw position"
              aria-valuemin={1}
              aria-valuemax={problem.b - 1}
              aria-valuenow={sawGap}
            >
              <SawSvg />
            </div>
          </div>
        )}

        <div className={`mill-stack ${view.separated ? 'mill-stack--apart' : ''}`} ref={stackRef}>
          {view.piles === null ? (
            <div className="mill-pile">
              <LogGrid rows={view.rows} cols={view.cols} />
              {view.sawActive &&
                view.marks.map((m) => (
                  <span key={m} className="mill-mark" style={{ left: pct(m) }}>
                    <span className="mill-flag">×{m}</span>
                  </span>
                ))}
            </div>
          ) : (
            view.piles.map((pile, i) => (
              <div key={i} className="mill-pile">
                <LogGrid rows={view.rows} cols={pile.cols} />
                {pile.subTotal !== null && (
                  <span
                    className="mill-price paper-card pop-in"
                    style={{ animationDelay: `${i * 260}ms` }}
                  >
                    {pile.fact} = {pile.subTotal}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="harbor-tally paper-card paper-card--parchment">{view.tally}</div>
    </div>
  );
}

/* ---------- the Mirror: same stack, quarter turn ---------- */

function MirrorStage({ problem, phase, onStagingDone }: MechanicProps) {
  const [rotated, setRotated] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => setRotated(false), [problem]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const view = mirrorView(problem, rotated, phase);

  const flip = () => {
    if (!view.flipActive) return;
    // The turn is a CSS transform on the SAME grid of planks — the DOM below
    // is untouched, so the visible quantity cannot change.
    setRotated(true);
    timers.current.push(setTimeout(onStagingDone, TURN_MS));
  };

  return (
    <div className="mill-play">
      {view.flipActive && (
        <div className="harbor-hint">Tap the mirror — turn the stack on its side!</div>
      )}

      <div className="mill-mirror-wrap">
        <div className={`mill-mirror-stage ${view.rotated ? 'mill-mirror-stage--rotated' : ''}`}>
          <LogGrid rows={view.rows} cols={view.cols} />
        </div>
        <button
          className={`mill-mirror-btn ${view.flipActive ? 'wiggle' : ''}`}
          onClick={flip}
          disabled={!view.flipActive}
          aria-label="Turn the stack in the mirror"
        >
          <MirrorSvg />
        </button>
      </div>

      {view.rotated && phase === 'staging' && (
        <div className="mill-fact paper-card pop-in">{view.fact} — the same stack!</div>
      )}

      {view.teachCounts && (
        <div className="mill-counts">
          {view.teachCounts.map((c, i) => (
            <span
              key={i}
              className="mill-count paper-card pop-in"
              style={{ animationDelay: `${i * 240}ms` }}
            >
              {c}
            </span>
          ))}
        </div>
      )}

      <div className="harbor-tally paper-card paper-card--parchment">{view.tally}</div>
    </div>
  );
}

/* ---------- shared bits ---------- */

function LogGrid({ rows, cols }: { rows: number; cols: number }) {
  return (
    <div className="mill-logs" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <span key={i} className="mill-log" />
      ))}
    </div>
  );
}

function SawSvg() {
  return (
    <svg viewBox="0 0 60 104" width={64} height={110} aria-hidden>
      <rect x="16" y="4" width="28" height="28" rx="10" fill="#d98f43" stroke="#3a2e2a" strokeWidth="4" />
      <rect x="24" y="12" width="12" height="12" rx="5" fill="#fff6e3" stroke="#3a2e2a" strokeWidth="3" />
      <path
        d="M22 32 L38 32 L38 84 L34 92 L30 84 L26 92 L22 84 Z"
        fill="#e8edf2"
        stroke="#3a2e2a"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MirrorSvg() {
  return (
    <svg viewBox="0 0 90 120" width={82} height={110} aria-hidden>
      <ellipse cx="45" cy="44" rx="34" ry="40" fill="#d98f43" stroke="#3a2e2a" strokeWidth="4" />
      <ellipse cx="45" cy="44" rx="24" ry="30" fill="#aee9f7" stroke="#3a2e2a" strokeWidth="4" />
      <path d="M34 34 q8 -10 18 -6" fill="none" stroke="#fff6e3" strokeWidth="5" strokeLinecap="round" />
      <rect x="39" y="84" width="12" height="30" rx="6" fill="#d98f43" stroke="#3a2e2a" strokeWidth="4" />
    </svg>
  );
}
