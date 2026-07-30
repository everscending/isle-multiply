// Rendered-markup checks for ticket #31: a persistent Captain's Orders panel
// on the Chart, rendering PREMISE_BEATS / GOAL / WHOS_WHO_ENTRIES (added by
// ticket #30, previously unrendered — see STORY.md "Stated in-product").
// Same rig as ChartScreen.test.tsx (ADR-0003 — no component-test framework):
// a <details>/<summary> disclosure keeps the panel's content in the static
// markup regardless of open/closed state, so renderToString is enough.

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ChartScreen } from './ChartScreen';
import { initProgress } from '../engine/mastery';
import { CAPTAINS_ORDERS_LABEL, GOAL, PREMISE_BEATS, WHOS_WHO_ENTRIES, WHOS_WHO_LABEL } from '../content/narrator';

const noop = () => {};

// React escapes text-node apostrophes as `&#x27;`; decode so assertions can
// compare against the plain-apostrophe strings the content files declare.
const html = () =>
  renderToString(
    <ChartScreen playerName="Sam" progress={initProgress()} lifetimeDeliveries={0} onSailIn={noop} />,
  ).replace(/&#x27;/g, "'");

describe("Captain's Orders panel (ticket #31)", () => {
  it('renders the toggle as a native disclosure, closed by default', () => {
    const markup = html();
    expect(markup).toContain(`<summary`);
    expect(markup).toContain(CAPTAINS_ORDERS_LABEL);
    expect(markup).not.toMatch(/<details[^>]*\sopen/);
  });

  it('renders every premise beat, attributing the speaker where one exists', () => {
    const markup = html();
    for (const beat of PREMISE_BEATS) {
      expect(markup).toContain(beat.text);
      if (beat.speaker) expect(markup).toContain(beat.speaker);
    }
  });

  it('renders the stated goal', () => {
    expect(html()).toContain(GOAL);
  });

  it("renders the who's-who, labelled, name and text for every entry", () => {
    const markup = html();
    expect(markup).toContain(WHOS_WHO_LABEL);
    for (const entry of WHOS_WHO_ENTRIES) {
      expect(markup).toContain(entry.name);
      expect(markup).toContain(entry.text);
    }
  });

  it('never states the central mystery (STORY.md §2 binding constraint)', () => {
    expect(html().toLowerCase()).not.toContain('cannot multiply');
  });
});
