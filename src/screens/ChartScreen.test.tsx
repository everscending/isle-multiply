// Rendered-markup checks for ticket #25: Fairshare Cove is hidden from the Chart
// entirely while unreleased, and the header fraction is derived from reachable
// skills only. Same rig as IslandScreen.test.tsx — renderToString, no component-test
// framework needed for a presentational check (ADR-0003).

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ChartScreen } from './ChartScreen';
import { initProgress, islandProgress } from '../engine/mastery';
import { REACHABLE_SKILLS } from '../engine/skills';
import { POSITIONS } from './chartLayout';
import { CHART_LOCKED_LABEL, CHART_NO_PROGRESS_LINE } from '../content/narrator';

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

describe('per-island rung meter (ticket #34)', () => {
  it('gives an open, selected island a rung meter matching islandProgress, undimmed', () => {
    const progress = initProgress();
    const { earned, total } = islandProgress(progress, 'harbor');
    const markup = html(progress);
    expect(markup).toContain(`Harbor of Groups, ${earned} of ${total}`);
    // Harbor is the only open island on a fresh save, so every rung mark belongs to it.
    const rungCount = (markup.match(/chart-progress-rung(?!-)/g) ?? []).length;
    expect(rungCount).toBe(total);
    // Harbor is the only open island and it's selected, so no meter is dimmed anywhere.
    expect(markup).not.toContain('chart-progress--dim');
  });

  it('gives an unselected but open island the same meter, dimmed', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    progress.skills['arrays'].status = 'mastered';
    progress.skills['skip-counting'].status = 'ready'; // opens Reef
    // Reef holds the only active work, so it becomes the default (selected) island;
    // Harbor stays open but is no longer selected.
    const markup = html(progress);
    // Search past the header: its "Next stop" line also names Rhythm Reef.
    const bodyStart = markup.indexOf('</header>');
    const harborIdx = markup.indexOf('Harbor of Groups', bodyStart);
    const reefIdx = markup.indexOf('Rhythm Reef', bodyStart);
    expect(markup.slice(harborIdx, reefIdx)).toContain('chart-progress--dim');
    expect(markup.slice(reefIdx)).not.toContain('chart-progress--dim');
  });

  it('gives a fogged island no meter and leaves its locked aria-label untouched', () => {
    const markup = html(initProgress());
    // Only Harbor is open on a fresh save; Reef and Mills are fogged and must
    // contribute no rung marks at all — CHART_LOCKED_LABEL stands with no
    // rung count appended (a rung count would leak how big an unseen island is).
    expect(markup).toContain(`aria-label="${CHART_LOCKED_LABEL}"`);
    expect(markup).not.toMatch(new RegExp(`${CHART_LOCKED_LABEL}, \\d`));
  });

  it('reads the meter full once every skill on the island is mastered, without gold tinting', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    progress.skills['arrays'].status = 'mastered';
    const { earned, total } = islandProgress(progress, 'harbor');
    expect(earned).toBe(total);
    const markup = html(progress);
    expect(markup).toContain(`Harbor of Groups, ${earned} of ${total}`);
    // Every rung reads lime (chart-progress-rung--earned); gold lives on the
    // button's mastery-glow only, never on the meter itself.
    const earnedRungCount = (markup.match(/chart-progress-rung chart-progress-rung--earned/g) ?? []).length;
    expect(earnedRungCount).toBe(total);
    expect(markup).toContain('chart-island-btn mastery-glow');
    expect(markup).not.toContain('chart-progress--gold');
  });
});

describe('Chart header rung line (ticket #34)', () => {
  it('still shows CHART_NO_PROGRESS_LINE before the very first answer', () => {
    const markup = html(initProgress());
    expect(markup).toContain(CHART_NO_PROGRESS_LINE);
  });

  it('shows a true rung tally instead of CHART_NO_PROGRESS_LINE once underway but nothing mastered yet', () => {
    const progress = initProgress();
    progress.clock = 8; // e.g. two runs of 4 problems, well past the old "0 skills" reading
    progress.skills['equal-groups'].tier = 1;
    progress.skills['equal-groups'].status = 'practicing';
    const markup = html(progress);
    expect(markup).not.toContain(CHART_NO_PROGRESS_LINE);
    expect(markup).toMatch(/\d+ of \d+ rungs climbed/);
  });

  it('still shows the "N of skills charted" line once something is mastered', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    const markup = html(progress);
    expect(markup).toContain(`1 of ${REACHABLE_SKILLS.length} skills charted`);
    expect(markup).not.toMatch(/rungs climbed/);
  });

  it('excludes fogged islands from the rung tally, so the total is never inflated by unseen islands', () => {
    const progress = initProgress();
    progress.clock = 4;
    progress.skills['equal-groups'].tier = 1;
    progress.skills['equal-groups'].status = 'practicing';
    const markup = html(progress);
    // Only Harbor (6 rungs) is open; Reef and Mills stay fogged and must not
    // inflate the denominator to the full released-map total of 20.
    expect(markup).toMatch(/1 of 6 rungs climbed/);
  });
});
