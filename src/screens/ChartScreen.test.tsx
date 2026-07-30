// Rendered-markup checks for ticket #25: Fairshare Cove is hidden from the Chart
// entirely while unreleased, and the header fraction is derived from reachable
// skills only. Same rig as IslandScreen.test.tsx — renderToString, no component-test
// framework needed for a presentational check (ADR-0003).

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ChartScreen } from './ChartScreen';
import { initProgress } from '../engine/mastery';
import { REACHABLE_SKILLS } from '../engine/skills';

const noop = () => {};

const html = (progress: ReturnType<typeof initProgress>, lifetimeDeliveries = 1) =>
  renderToString(
    <ChartScreen
      playerName="Sam"
      progress={progress}
      lifetimeDeliveries={lifetimeDeliveries}
      onSailIn={noop}
    />,
  );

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
    expect(markup).toContain(`1 of ${REACHABLE_SKILLS.length} skills woken`);
    expect(REACHABLE_SKILLS.length).toBe(6);
  });
});
