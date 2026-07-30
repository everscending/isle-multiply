// Interactive checks for ticket #32: a skippable Prologue beat on first
// launch, stepping through PREMISE_BEATS then closing on GOAL/WHOS_WHO_ENTRIES.
// jsdom + createRoot/act, same minimal harness as useGame.test.tsx (ADR-0003 —
// no component-test framework) — this component's whole point is its step
// state machine, so unlike the other screens' renderToString-only checks,
// exercising real clicks is the seam that actually needs covering.

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PrologueScreen } from './PrologueScreen';
import {
  GOAL,
  PREMISE_BEATS,
  PROLOGUE_NEXT_BUTTON,
  PROLOGUE_SET_SAIL_BUTTON,
  PROLOGUE_SKIP_BUTTON,
  WHOS_WHO_ENTRIES,
  WHOS_WHO_LABEL,
} from '../content/narrator';

function renderPrologue() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root: Root = createRoot(container);
  let done = 0;

  act(() => {
    root.render(<PrologueScreen onDone={() => done++} />);
  });

  return {
    container,
    get doneCount() {
      return done;
    },
    button(label: string): HTMLButtonElement {
      const btn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent === label);
      if (!btn) throw new Error(`no button labelled "${label}"`);
      return btn;
    },
    click(label: string) {
      act(() => this.button(label).click());
    },
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe('PrologueScreen (ticket #32)', () => {
  let screen: ReturnType<typeof renderPrologue>;

  beforeEach(() => {
    screen = renderPrologue();
  });

  afterEach(() => {
    screen.unmount();
  });

  it('opens on the first premise beat', () => {
    expect(screen.container.textContent).toContain(PREMISE_BEATS[0].text);
  });

  it('Skip calls onDone immediately, from the very first beat', () => {
    screen.click(PROLOGUE_SKIP_BUTTON);
    expect(screen.doneCount).toBe(1);
  });

  it('Next steps through every beat in order, then closes on GOAL and every who\'s-who entry', () => {
    for (let i = 1; i < PREMISE_BEATS.length; i++) {
      screen.click(PROLOGUE_NEXT_BUTTON);
      expect(screen.container.textContent).toContain(PREMISE_BEATS[i].text);
    }
    // One more Next off the last beat reaches the closing step.
    screen.click(PROLOGUE_NEXT_BUTTON);
    expect(screen.container.textContent).toContain(GOAL);
    expect(screen.container.textContent).toContain(WHOS_WHO_LABEL);
    for (const entry of WHOS_WHO_ENTRIES) {
      expect(screen.container.textContent).toContain(entry.name);
      expect(screen.container.textContent).toContain(entry.text);
    }
  });

  it('the closing step has no Skip button — Set sail! is the only, non-redundant action', () => {
    for (let i = 1; i <= PREMISE_BEATS.length; i++) screen.click(PROLOGUE_NEXT_BUTTON);
    expect(() => screen.button(PROLOGUE_SKIP_BUTTON)).toThrow();
    screen.click(PROLOGUE_SET_SAIL_BUTTON);
    expect(screen.doneCount).toBe(1);
  });

  it('never states the central mystery (STORY.md §2 binding constraint), at any step', () => {
    expect(screen.container.textContent?.toLowerCase()).not.toContain('cannot multiply');
    for (let i = 1; i <= PREMISE_BEATS.length; i++) {
      screen.click(PROLOGUE_NEXT_BUTTON);
      expect(screen.container.textContent?.toLowerCase()).not.toContain('cannot multiply');
    }
  });
});
