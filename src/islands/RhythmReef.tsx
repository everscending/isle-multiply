// Rhythm Reef: skip counting as motion. The drum plays the run-up — posts
// light one beat at a time (5, 10, 15, 20…) — and the player supplies the
// NEXT number. Skip counting is how kids internalize the ×2/×5/×10 anchor
// facts they later derive everything else from. Skip-Drum (UX_SPEC §6.2)
// counts the whole run-up in one jump instead of one post at a time — the
// tool stages the crossing, the child still supplies the answer (ADR-0007).

import { useEffect, useRef, useState } from 'react';
import type { MechanicProps } from '../screens/IslandScreen';
import { toolApplies } from '../engine/tools';
import { playDrumHit } from '../audio/sound';

export function RhythmReef({ problem, phase, activeTool, onStagingDone }: MechanicProps) {
  const seq = problem.sequence ?? [];
  const [lit, setLit] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const toolActive = activeTool !== null && toolApplies(activeTool, problem.skill);
  // A held tool that can't help here is inert — a small shake, nothing else (UX_SPEC §6.5).
  const toolInert = activeTool !== null && !toolActive;
  // While the tool holds the crossing, it's already fully counted out.
  const displayLit = toolActive ? seq.length : lit;

  useEffect(() => {
    setLit(0);
    setPlaying(false);
  }, [problem]);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  // Skip-Drum: count the whole run-up in one jump, no beat-by-beat play needed.
  useEffect(() => {
    if (phase === 'staging' && toolActive && lit < seq.length) {
      setLit(seq.length);
      playDrumHit();
      timers.current.push(setTimeout(onStagingDone, 650));
    }
  }, [phase, toolActive, lit, seq.length, onStagingDone]);

  const play = () => {
    if (phase !== 'staging' || playing || toolActive) return;
    setPlaying(true);
    timer.current = setInterval(() => {
      playDrumHit();
      setLit((n) => {
        if (n + 1 >= seq.length) {
          if (timer.current) clearInterval(timer.current);
          timers.current.push(setTimeout(onStagingDone, 650));
        }
        return n + 1;
      });
    }, 620);
  };

  return (
    <div className={`reef-play ${toolInert ? 'shake' : ''}`}>
      {phase === 'staging' && !playing && !toolActive && (
        <div className="harbor-hint">Tap the drum to hear the crossing!</div>
      )}

      <div className="reef-posts">
        {seq.map((n, i) => (
          <div key={i} className="reef-post-wrap">
            <div className={`reef-post ${i < displayLit ? 'reef-post--lit pop-in' : ''}`}>
              <span className="reef-post-num">{i < displayLit ? n : ''}</span>
            </div>
            {/* Teaching: show the jump size between posts. */}
            {phase === 'teaching' && i > 0 && (
              <span className="reef-jump pop-in" style={{ animationDelay: `${i * 300}ms` }}>
                +{problem.b}
              </span>
            )}
          </div>
        ))}
        <div className="reef-post-wrap">
          {phase === 'teaching' && (
            <span className="reef-jump pop-in" style={{ animationDelay: `${seq.length * 300}ms` }}>
              +{problem.b}
            </span>
          )}
          <div
            className={`reef-post reef-post--goal ${
              phase === 'celebrating' || phase === 'revealed' ? 'reef-post--lit pop-in' : ''
            }`}
          >
            <span className="reef-post-num">
              {phase === 'celebrating' || phase === 'revealed' ? problem.answer : '?'}
            </span>
          </div>
        </div>
      </div>

      <button
        className={`reef-drum ${playing ? 'reef-drum--playing' : toolActive ? '' : 'wiggle'}`}
        onClick={play}
        disabled={phase !== 'staging' || playing || toolActive}
        aria-label="Play the drum"
      >
        <svg viewBox="0 0 120 100" width={120} height={100} aria-hidden>
          <ellipse cx="60" cy="78" rx="46" ry="14" fill="#a3672a" stroke="#3a2e2a" strokeWidth="4" />
          <rect x="14" y="34" width="92" height="44" fill="#d98f43" stroke="#3a2e2a" strokeWidth="4" />
          <ellipse cx="60" cy="34" rx="46" ry="16" fill="#fff6e3" stroke="#3a2e2a" strokeWidth="4" />
          <path d="M24 44 L44 70 M64 44 L44 70 M64 44 L84 70 M104 44 L84 70" stroke="#ff6b57" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
