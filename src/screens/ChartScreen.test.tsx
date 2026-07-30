// Rendered-markup checks for ticket #25: Fairshare Cove is hidden from the Chart
// entirely while unreleased, and the header fraction is derived from reachable
// skills only. Same rig as IslandScreen.test.tsx — renderToString, no component-test
// framework needed for a presentational check (ADR-0003).

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ChartScreen } from './ChartScreen';
import { initProgress } from '../engine/mastery';
import { REACHABLE_SKILLS } from '../engine/skills';
import { POSITIONS } from './chartLayout';

const noop = () => {};

const html = (progress: ReturnType<typeof initProgress>) =>
  renderToString(<ChartScreen playerName="Sam" progress={progress} onSailIn={noop} />);

describe('Fairshare Cove hidden while unreleased (ticket #25)', () => {
  it('is absent from the chart entirely', () => {
    const markup = html(initProgress());
    expect(markup).not.toContain('Fairshare Cove');
    expect(markup).not.toContain('Cassia');
  });

  it('stays absent even when division is unlocked', () => {
    const progress = initProgress();
    progress.skills.division.status = 'ready';
    const markup = html(progress);
    expect(markup).not.toContain('Fairshare Cove');
  });

  it('stays absent even when division is mastered (stale save)', () => {
    const progress = initProgress();
    progress.skills.division.status = 'mastered';
    const markup = html(progress);
    expect(markup).not.toContain('Fairshare Cove');
  });

  it('header reads "N of <reachable>" skills, not the full skill count', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    const markup = html(progress);
    expect(markup).toContain(`1 of ${REACHABLE_SKILLS.length} skills charted`);
    expect(REACHABLE_SKILLS.length).toBe(6);
  });
});

describe('boat/selection defaults to where the work is, not the farthest open island (ticket #29)', () => {
  it('opens at Reef when Reef holds the weakest active skill and Mills is farther along ISLAND_ORDER', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    progress.skills['arrays'].status = 'mastered';
    progress.skills['skip-counting'].status = 'mastered';
    // Reef still has weak, untouched work at tier 0 (e.g. it dropped back after a struggle).
    progress.skills['square-facts'].status = 'practicing';
    // Mills is open (mirror unlocked) but its skill is just as fresh — this is not a case
    // where Mills is genuinely further along, only farther in ISLAND_ORDER.
    progress.skills['mirror'].status = 'ready';

    const markup = html(progress);

    // The boat sits at Reef's position, not Mills'.
    expect(markup).toContain(`left:${POSITIONS.reef.x - 150}px`);
    expect(markup).not.toContain(`left:${POSITIONS.mills.x - 150}px`);
    // Reef is the selected (undimmed) plate; Mills' plate is dimmed.
    expect(markup).toContain('Rhythm Reef');
    expect(markup).toMatch(/chart-island--selected[^]*Rhythm Reef/);
    expect(markup).toMatch(/Splitwood Mills[^]*chart-island-plate--dim/);
    // The header names Reef as the next stop.
    expect(markup).toContain('Next stop: Rhythm Reef');
  });

  it('falls back to the earliest open island when nothing is currently active', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    progress.skills['arrays'].status = 'mastered';
    progress.skills['skip-counting'].status = 'mastered';
    progress.skills['square-facts'].status = 'mastered';
    progress.skills['mirror'].status = 'mastered';
    progress.skills['split'].status = 'mastered';

    const markup = html(progress);

    expect(markup).toContain(`left:${POSITIONS.harbor.x - 150}px`);
    expect(markup).not.toContain(`left:${POSITIONS.mills.x - 150}px`);
  });

  it('shows no "Next stop" line before the first delivery', () => {
    const markup = html(initProgress());
    expect(markup).not.toContain('Next stop:');
  });
});
