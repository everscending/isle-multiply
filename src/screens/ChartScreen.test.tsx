// Rendered-markup checks for ticket #25: Cove becomes a fogged "coming soon" teaser
// rather than a sailable island, and the header fraction is derived from reachable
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

describe('Fairshare Cove as a coming-soon teaser (ticket #25)', () => {
  it('renders the coming-soon plate and a disabled button', () => {
    const markup = html(initProgress());
    expect(markup).toContain('Fairshare Cove — coming soon');
    const btnStart = markup.indexOf('coming soon');
    const buttonMarkup = markup.slice(Math.max(0, btnStart - 400), btnStart);
    expect(buttonMarkup).toContain('disabled');
  });

  it('never renders a SAIL IN button for Cove, even when division is unlocked', () => {
    const progress = initProgress();
    progress.skills.division.status = 'ready';
    const markup = html(progress);
    const coveIndex = markup.indexOf('Fairshare Cove — coming soon');
    const coveSection = markup.slice(Math.max(0, coveIndex - 800), coveIndex + 200);
    expect(coveSection).not.toContain('SAIL IN');
  });

  it('does not render mastery-glow for Cove even when division is mastered (stale save)', () => {
    const progress = initProgress();
    progress.skills.division.status = 'mastered';
    const markup = html(progress);
    const coveIndex = markup.indexOf('Fairshare Cove — coming soon');
    const coveSection = markup.slice(Math.max(0, coveIndex - 800), coveIndex);
    expect(coveSection).not.toContain('mastery-glow');
  });

  it('header reads "N of <reachable>" skills, not the full skill count', () => {
    const progress = initProgress();
    progress.skills['equal-groups'].status = 'mastered';
    const markup = html(progress);
    expect(markup).toContain(`1 of ${REACHABLE_SKILLS.length} skills woken`);
    expect(REACHABLE_SKILLS.length).toBe(6);
  });
});
