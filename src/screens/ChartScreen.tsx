import { useState } from 'react';
import { ISLANDS, ISLAND_ORDER, REACHABLE_SKILLS, SKILLS, type IslandId } from '../engine/skills';
import { islandProgress, isIslandOpen, weakestActiveSkill, type Progress } from '../engine/mastery';
import { POSITIONS } from './chartLayout';
import { GoalAndWhosWho } from './GoalAndWhosWho';
import {
  CAPTAINS_ORDERS_LABEL,
  chartNextStopLine,
  chartRungsProgressLine,
  CHART_LOCKED_LABEL,
  CHART_LOCKED_PLATE,
  CHART_NO_PROGRESS_LINE,
  islandRungsLabel,
  PREMISE_BEATS,
} from '../content/narrator';

interface Props {
  playerName: string;
  progress: Progress;
  onSailIn: (id: IslandId) => void;
}

/** An island is AWAKE (lit gold) when it's released and all its skills are mastered.
 *  Gating on `released` too keeps a stale save with an unreleased skill already
 *  mastered from rendering a gold island that refuses to open. */
function isAwake(p: Progress, id: IslandId): boolean {
  const island = ISLANDS[id];
  return island.released && island.skills.every((s) => p.skills[s].status === 'mastered');
}

/** The island holding the weakest active skill across every open island —
 *  the engine's own `weakestActiveSkill` (mastery.ts), so the boat starts
 *  where the engine is really headed instead of at whichever island is
 *  farthest in `ISLAND_ORDER` (ticket #29). Falls back to the earliest open
 *  island when nothing is currently active (everything mastered or resting
 *  on a spaced re-check). */
function pickDefaultIsland(p: Progress): IslandId {
  const open = ISLAND_ORDER.filter((id) => isIslandOpen(p, id));
  if (open.length === 0) return 'harbor';
  const openSkills = open.flatMap((id) => ISLANDS[id].skills);
  const skill = weakestActiveSkill(p, openSkills);
  return skill ? (SKILLS[skill].island ?? open[0]) : open[0];
}

/** A per-island rung meter (ticket #34): each mark is a tier climbed, or the
 *  spaced re-check past the top one — the same "row of marks = countable
 *  progress" vocabulary as the delivery dots (`IslandScreen.tsx`), not a
 *  continuous bar. Only rendered for open islands; a fogged island gets no
 *  meter at all, so a rung count never leaks how big an unseen island is. */
function IslandProgressMeter({ earned, total, dim, label }: { earned: number; total: number; dim: boolean; label: string }) {
  return (
    <div className={`chart-progress ${dim ? 'chart-progress--dim' : ''}`}>
      <div className="chart-progress-meter">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`chart-progress-rung ${i < earned ? 'chart-progress-rung--earned' : ''}`} />
        ))}
      </div>
      <span className="chart-progress-label">{label}</span>
    </div>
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
        <GoalAndWhosWho />
      </div>
    </details>
  );
}

export function ChartScreen({ playerName, progress, onSailIn }: Props) {
  const defaultIslandId = pickDefaultIsland(progress);
  const [selected, setSelected] = useState<IslandId>(defaultIslandId);

  const masteredCount = REACHABLE_SKILLS.filter((s) => progress.skills[s].status === 'mastered').length;

  const releasedIslands = ISLAND_ORDER.filter((id) => ISLANDS[id].released);
  const totalRungs = releasedIslands.reduce(
    (acc, id) => {
      const { earned, total } = islandProgress(progress, id);
      return { earned: acc.earned + earned, total: acc.total + total };
    },
    { earned: 0, total: 0 },
  );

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
            {masteredCount > 0
              ? `${masteredCount} of ${REACHABLE_SKILLS.length} skills woken`
              : progress.clock === 0
                ? CHART_NO_PROGRESS_LINE
                : chartRungsProgressLine(totalRungs.earned, totalRungs.total)}
          </span>
          {masteredCount > 0 && <span>{chartNextStopLine(ISLANDS[defaultIslandId].name)}</span>}
        </div>
      </header>

      {releasedIslands.map((id) => {
        const open = isIslandOpen(progress, id);
        const awake = isAwake(progress, id);
        const pos = POSITIONS[id];
        const island = ISLANDS[id];
        const plate = open ? island.name : CHART_LOCKED_PLATE;
        const isSelected = selected === id;
        const { earned, total } = islandProgress(progress, id);
        const rungsLabel = islandRungsLabel(earned, total);
        const label = open ? `${island.name}, ${rungsLabel}` : CHART_LOCKED_LABEL;
        return (
          <div
            key={id}
            className={`chart-island ${open ? '' : 'chart-island--fogged'} ${
              isSelected ? 'chart-island--selected' : ''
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
            <div className={`chart-island-plate paper-card ${isSelected ? '' : 'chart-island-plate--dim'}`}>
              {plate}
            </div>
            {open && (
              <IslandProgressMeter earned={earned} total={total} dim={!isSelected} label={rungsLabel} />
            )}
            {isSelected && open && (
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
