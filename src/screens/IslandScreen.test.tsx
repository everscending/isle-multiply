// Rendered-markup checks for the narrative beats added by ticket #11: the
// Tallyman memo (on island entry) and the Bottle chapter (at Harbor Arrival).
// Uses react-dom/server, same rig as mechanicFor.test.tsx — no component-test
// framework needed for a presentational check (ADR-0003).

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { IslandScreen } from './IslandScreen';
import type { RunState } from '../game/useGame';
import type { Problem } from '../engine/problems';
import { initProgress } from '../engine/mastery';
import { BOTTLE_CHAPTERS } from '../content/bottle';
import { TALLYMAN_MEMOS } from '../content/characters';

const problem: Problem = { skill: 'equal-groups', tier: 0, a: 3, b: 4, answer: 12, choices: [10, 12, 14] };

const noop = () => {};

const baseRun: RunState = {
  islandId: 'harbor',
  stopIndex: 0,
  results: [],
  events: [],
  problem,
  arrived: false,
  tallymanMemo: null,
  bottleChapter: null,
};

const html = (run: RunState) =>
  renderToString(
    <IslandScreen
      run={run}
      progress={initProgress()}
      onStopComplete={noop}
      onKeepSailing={noop}
      onBackToChart={noop}
    />,
  );

describe('the island backdrop (ticket #16)', () => {
  it('is present and precedes the header in DOM order', () => {
    // `.island-screen` never establishes its own stacking context, so the
    // backdrop relies on plain DOM order (not z-index) to paint behind the
    // header/play/footer content — see the comment on `.island-backdrop` in
    // screens.css. If this ever regresses to appear after the header, the
    // backdrop would still be visually correct today, but a future z-index
    // added to `.island-backdrop` (e.g. a well-intentioned "z-index: -1") would
    // silently hide it behind `.island-screen`'s own opaque background again.
    const markup = html(baseRun);
    const backdropIndex = markup.indexOf('island-backdrop');
    const headerIndex = markup.indexOf('island-header');
    expect(backdropIndex).toBeGreaterThan(-1);
    expect(headerIndex).toBeGreaterThan(-1);
    expect(backdropIndex).toBeLessThan(headerIndex);
  });
});

describe('the Tallyman memo (on island entry, UX_SPEC §7)', () => {
  it('is absent when the run has none', () => {
    expect(html(baseRun)).not.toContain('memo-card');
  });

  it('renders the memo text when one is set, without hiding the order card or the mechanic', () => {
    const memoText = TALLYMAN_MEMOS[0].text;
    const markup = html({ ...baseRun, tallymanMemo: memoText });
    expect(markup).toContain('memo-card');
    expect(markup).toContain(memoText);
    // Never a blocker — the order card and staging mechanic still render underneath it.
    expect(markup).toContain('order-card');
    expect(markup).toContain('harbor-play');
  });
});

describe('the Bottle chapter (at Harbor Arrival, keyed to lifetime deliveries)', () => {
  const arrivedRun: RunState = {
    ...baseRun,
    stopIndex: 4,
    results: [true, true, true, true],
    arrived: true,
  };

  it('is absent from Harbor Arrival when the run unlocked no chapter', () => {
    const markup = html(arrivedRun);
    expect(markup).toContain('arrival-scrim');
    expect(markup).not.toContain('bottle-card');
  });

  it('renders the chapter text and its signature, and never removes the Keep Sailing / Back to Chart actions', () => {
    const chapter = BOTTLE_CHAPTERS[0];
    const markup = html({ ...arrivedRun, bottleChapter: chapter });
    expect(markup).toContain('bottle-card');
    // react-dom/server HTML-escapes apostrophes, so compare against escaped text.
    expect(markup).toContain(chapter.text.replace(/'/g, '&#x27;'));
    expect(markup).toContain(chapter.signature);
    // A child who ignores the Bottle entirely can still act on the arrival screen.
    expect(markup).toContain('arrival-actions');
    expect((markup.match(/btn-chunk/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
