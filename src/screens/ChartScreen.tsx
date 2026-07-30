import { useState } from 'react';
import { ISLANDS, ISLAND_ORDER, REACHABLE_SKILLS, type IslandId } from '../engine/skills';
import type { Progress } from '../engine/mastery';
import { POSITIONS } from './chartLayout';
import {
  CHART_INTRO_ASIDE,
  CHART_INTRO_DECREE,
  CHART_INTRO_SIGNATURE,
  CHART_LOCKED_LABEL,
  CHART_LOCKED_PLATE,
  TALLYMAN_LABEL,
  islandComingSoonLabel,
  islandComingSoonPlate,
} from '../content/narrator';

interface Props {
  playerName: string;
  progress: Progress;
  lifetimeDeliveries: number;
  onSailIn: (id: IslandId) => void;
}

/** An island can be sailed to once it's released and any of its skills is unlocked. */
function isOpen(p: Progress, id: IslandId): boolean {
  const island = ISLANDS[id];
  return island.released && island.skills.some((s) => p.skills[s].status !== 'locked');
}

/** An island is AWAKE (lit gold) when it's released and all its skills are mastered.
 *  Gating on `released` too keeps a stale save with an unreleased skill already
 *  mastered from rendering a gold island that refuses to open. */
function isAwake(p: Progress, id: IslandId): boolean {
  const island = ISLANDS[id];
  return island.released && island.skills.every((s) => p.skills[s].status === 'mastered');
}

/** The plate/aria-label pair resolves the same three-way state either way: open →
 *  the island's own name; locked but released → the generic reveal; unreleased →
 *  named as a teaser. */
function islandSignage(open: boolean, island: (typeof ISLANDS)[IslandId]): { plate: string; label: string } {
  if (open) return { plate: island.name, label: island.name };
  if (island.released) return { plate: CHART_LOCKED_PLATE, label: CHART_LOCKED_LABEL };
  return { plate: islandComingSoonPlate(island.name), label: islandComingSoonLabel(island.name) };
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

  const masteredCount = REACHABLE_SKILLS.filter((s) => progress.skills[s].status === 'mastered').length;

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
              : `${masteredCount} of ${REACHABLE_SKILLS.length} skills woken`}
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
        const { plate, label } = islandSignage(open, island);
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
              aria-label={label}
            >
              <IslandThumb id={id} />
            </button>
            <div className={`chart-island-plate paper-card ${selected === id ? '' : 'chart-island-plate--dim'}`}>
              {plate}
            </div>
            {selected === id && open && (
              <button className="btn-chunk btn-chunk--teal chart-sail pop-in" onClick={() => onSailIn(id)}>
                SAIL IN
              </button>
            )}
          </div>
        );
      })}

      <img
        src="/img/boat-player@2x.png"
        alt=""
        className="chart-boat bob"
        width={170}
        style={{ left: POSITIONS[selected].x - 150, top: POSITIONS[selected].y + 60 }}
      />
    </div>
  );
}
