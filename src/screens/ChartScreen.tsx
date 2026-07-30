import { useState } from 'react';
import { ISLANDS, ISLAND_ORDER, SKILLS, type IslandId } from '../engine/skills';
import type { Progress } from '../engine/mastery';
import type { ToolId } from '../engine/tools';
import { ToolRack } from '../ui/ToolRack';
import { FOGGED_POS, POSITIONS } from './chartLayout';
import {
  CHART_INTRO_ASIDE,
  CHART_INTRO_DECREE,
  CHART_INTRO_SIGNATURE,
  TALLYMAN_LABEL,
} from '../content/narrator';

interface Props {
  playerName: string;
  progress: Progress;
  lifetimeDeliveries: number;
  onSailIn: (id: IslandId) => void;
}

/** An island can be sailed to once any of its skills is unlocked. */
function isOpen(p: Progress, id: IslandId): boolean {
  return ISLANDS[id].skills.some((s) => p.skills[s].status !== 'locked');
}

/** An island is AWAKE (lit gold) when all its skills are mastered. */
function isAwake(p: Progress, id: IslandId): boolean {
  return ISLANDS[id].skills.every((s) => p.skills[s].status === 'mastered');
}

/** Generic fogged-island silhouette for the always-fogged horizon teaser —
 * not one of the four real islands, so it has no island-thumb asset of its
 * own (ticket #24). */
function IslandArt() {
  return (
    <svg viewBox="0 0 200 140" width={200} height={140} aria-hidden>
      <ellipse cx="100" cy="112" rx="88" ry="24" fill="#0e8aa8" opacity="0.35" />
      <ellipse cx="100" cy="100" rx="80" ry="30" fill="#f7e6c4" stroke="#3a2e2a" strokeWidth="4" />
      <ellipse cx="100" cy="94" rx="62" ry="20" fill="#9aa7ab" stroke="#3a2e2a" strokeWidth="3.5" />
      <rect x="95" y="34" width="8" height="52" rx="3" fill="#a3672a" stroke="#3a2e2a" strokeWidth="3" />
      <path d="M97 30 Q70 32 74 52 Q90 44 98 48 Z" fill="#2ec4b6" stroke="#3a2e2a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M101 30 Q128 32 124 52 Q108 44 100 48 Z" fill="#a4e022" stroke="#3a2e2a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M99 28 L124 34 L99 42 Z" fill="#ff6b57" stroke="#3a2e2a" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

/** A real island's Chart node — generated art (assets/INVENTORY.md,
 * island-thumb-*), one image per island. Awake vs. asleep is carried by the
 * button's mastery-glow CSS, not by swapping art. */
function IslandThumb({ id }: { id: IslandId }) {
  return (
    <img
      src={`/img/island-thumb-${id}.png`}
      srcSet={`/img/island-thumb-${id}.png 1x, /img/island-thumb-${id}@2x.png 2x`}
      alt=""
      width={200}
      height={140}
      className="chart-island-thumb"
    />
  );
}

export function ChartScreen({ playerName, progress, lifetimeDeliveries, onSailIn }: Props) {
  const firstOpen = ISLAND_ORDER.filter((id) => isOpen(progress, id)).pop() ?? 'harbor';
  const [selected, setSelected] = useState<IslandId>(firstOpen);
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);

  const masteredCount = Object.values(progress.skills).filter((s) => s.status === 'mastered').length;

  return (
    <div className="chart-screen">
      <img
        src="/img/chart-map-bg.png"
        srcSet="/img/chart-map-bg.png 1x, /img/chart-map-bg@2x.png 2x"
        alt=""
        className="chart-map-bg"
        width={1280}
        height={800}
      />

      <header className="chart-header">
        <div className="paper-card paper-card--parchment chart-title tilt-l">
          <strong>{playerName}&rsquo;s Chart</strong>
          <span>
            {masteredCount === 0
              ? 'The islands are still asleep. Deliver, and wake them.'
              : `${masteredCount} of ${Object.keys(SKILLS).length} skills woken`}
          </span>
        </div>
      </header>

      {lifetimeDeliveries === 0 && (
        <div className="chart-intro paper-card paper-card--parchment notice-card">
          <span className="notice-label">{TALLYMAN_LABEL}</span>
          <p className="notice-text">{CHART_INTRO_DECREE}</p>
          <p className="notice-text chart-intro-aside">{CHART_INTRO_ASIDE}</p>
          <span className="bottle-signature">{CHART_INTRO_SIGNATURE}</span>
        </div>
      )}

      {ISLAND_ORDER.map((id) => {
        const open = isOpen(progress, id);
        const awake = isAwake(progress, id);
        const pos = POSITIONS[id];
        const island = ISLANDS[id];
        return (
          <div
            key={id}
            className={`chart-island ${open ? '' : 'chart-island--fogged'} ${
              selected === id ? 'chart-island--selected' : ''
            }`}
            style={{ left: pos.x, top: pos.y }}
          >
            <button
              className={`chart-island-btn ${awake ? 'mastery-glow' : ''}`}
              disabled={!open}
              onClick={() => setSelected(id)}
              aria-label={open ? island.name : 'A sleeping island, hidden in fog'}
            >
              <IslandThumb id={id} />
            </button>
            <div className={`chart-island-plate paper-card ${selected === id ? '' : 'chart-island-plate--dim'}`}>
              {open ? island.name : '? ? ?'}
            </div>
            {selected === id && open && (
              <button className="btn-chunk btn-chunk--teal chart-sail pop-in" onClick={() => onSailIn(id)}>
                SAIL IN
              </button>
            )}
          </div>
        );
      })}

      {/* The fogged next island — always one more thing on the horizon. */}
      <div className="chart-island chart-island--fogged" style={{ left: FOGGED_POS.x, top: FOGGED_POS.y }}>
        <div className="chart-fog" aria-hidden>
          <IslandArt />
        </div>
        <div className="chart-island-plate paper-card chart-island-plate--dim">? ? ?</div>
      </div>

      <img
        src="/img/boat-player@2x.png"
        alt=""
        className="chart-boat bob"
        width={170}
        style={{ left: POSITIONS[selected].x - 150, top: POSITIONS[selected].y + 60 }}
      />

      <ToolRack
        progress={progress}
        activeTool={activeTool}
        onChangeActiveTool={setActiveTool}
        className="tool-rack--chart"
      />
    </div>
  );
}
