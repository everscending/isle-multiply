import { useState } from 'react';
import { ISLANDS, ISLAND_ORDER, REACHABLE_SKILLS, type IslandId } from '../engine/skills';
import type { Progress } from '../engine/mastery';
import { POSITIONS } from './chartLayout';
import {
  CAPTAINS_ORDERS_LABEL,
  CHART_LOCKED_LABEL,
  CHART_LOCKED_PLATE,
  CHART_NO_PROGRESS_LINE,
  GOAL,
  PREMISE_BEATS,
  WHOS_WHO_ENTRIES,
  WHOS_WHO_LABEL,
} from '../content/narrator';

interface Props {
  playerName: string;
  progress: Progress;
  /** Unused here — reserved for #32 (the skippable first-launch Prologue). */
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

/** The premise/goal/who's-who as a persistent reference (ticket #31) — a
 * native <details> disclosure rather than React state, so it needs no
 * dismiss handling and stays open across re-renders until the player
 * collapses it themselves. */
function CaptainsOrdersPanel() {
  return (
    <details className="captains-orders">
      <summary className="captains-orders-summary paper-card paper-card--parchment tilt-l">
        {CAPTAINS_ORDERS_LABEL}
      </summary>
      <div className="captains-orders-panel paper-card">
        <div className="captains-orders-premise">
          {PREMISE_BEATS.map((beat, i) => (
            <p key={i} className="captains-orders-beat">
              {beat.speaker && <strong>{beat.speaker}: </strong>}
              {beat.text}
            </p>
          ))}
        </div>
        <p className="captains-orders-goal paper-card paper-card--parchment">{GOAL}</p>
        <div className="captains-orders-whoswho">
          <h3>{WHOS_WHO_LABEL}</h3>
          <dl>
            {WHOS_WHO_ENTRIES.map((entry) => (
              <div key={entry.name} className="captains-orders-who">
                <dt>{entry.name}</dt>
                <dd>{entry.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </details>
  );
}

export function ChartScreen({ playerName, progress, onSailIn }: Props) {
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

      <CaptainsOrdersPanel />

      <header className="chart-header">
        <div className="paper-card paper-card--parchment chart-title tilt-l">
          <strong>{playerName}&rsquo;s Chart</strong>
          <span>
            {masteredCount === 0 ? CHART_NO_PROGRESS_LINE : `${masteredCount} of ${REACHABLE_SKILLS.length} skills woken`}
          </span>
        </div>
      </header>

      {ISLAND_ORDER.filter((id) => ISLANDS[id].released).map((id) => {
        const open = isOpen(progress, id);
        const awake = isAwake(progress, id);
        const pos = POSITIONS[id];
        const island = ISLANDS[id];
        const plate = open ? island.name : CHART_LOCKED_PLATE;
        const label = open ? island.name : CHART_LOCKED_LABEL;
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
