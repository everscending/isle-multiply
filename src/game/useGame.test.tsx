// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGame } from './useGame';
import { ISLANDS } from '../engine/skills';
import { tallymanMemo } from '../content/narrator';
import { BOTTLE_CHAPTERS } from '../content/bottle';

/** Minimal hook harness — no @testing-library dependency needed for this one hook. */
function renderUseGame() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root: Root = createRoot(container);
  let api!: ReturnType<typeof useGame>;

  function Harness() {
    api = useGame();
    return null;
  }

  act(() => {
    root.render(<Harness />);
  });

  return {
    get current() {
      return api;
    },
    unmount() {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe('useGame drop-back pin', () => {
  let harness: ReturnType<typeof renderUseGame>;

  beforeEach(() => {
    localStorage.clear();
    harness = renderUseGame();
  });

  afterEach(() => {
    harness.unmount();
  });

  it('holds a drop-back pin as run state, never writing it into Progress or the persisted save', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('mills')); // 'mirror'/'split' start locked -> served anyway

    // Two correct, then two consecutive misses on the run's last stop: the drop-back
    // fires exactly when the run ends (done), so the pin is HELD, not immediately consumed.
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(false));
    act(() => harness.current.completeStop(false));

    expect(harness.current.run?.arrived).toBe(true);
    expect(harness.current.run?.events.some((e) => e.type === 'drop-back')).toBe(true);

    const { save } = harness.current;
    expect(save).not.toBeNull();
    expect(Object.keys(save!.progress)).toEqual(['clock', 'skills']);
    for (const state of Object.values(save!.progress.skills)) {
      expect(Object.keys(state)).toEqual([
        'status',
        'tier',
        'window',
        'missStreak',
        'recheckAt',
        'reviewMisses',
      ]);
    }
    expect(JSON.stringify(save)).not.toMatch(/pin/i);
    expect(localStorage.getItem('isle-multiply-save-v1')).not.toMatch(/pin/i);

    // Behavioural half: the held pin is what gets served next, not just discarded.
    act(() => harness.current.keepSailing());
    expect(harness.current.run?.problem.skill).toBe('skip-counting');
  });

  it('clears a held pin on resetGame/startNew so it cannot leak into the next save', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('mills'));
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(false));
    act(() => harness.current.completeStop(false));
    expect(harness.current.run?.events.some((e) => e.type === 'drop-back')).toBe(true);

    act(() => harness.current.resetGame());
    act(() => harness.current.startNew('Fresh'));
    act(() => harness.current.sailIn('mills'));

    // A leaked pin would force 'skip-counting'; a clean start serves the island's own skill.
    expect(harness.current.run?.problem.skill).toBe('mirror');
    expect(JSON.stringify(harness.current.save)).not.toMatch(/pin/i);
  });
});

describe('narrative beats (UX_SPEC §7): Tallyman memo on entry, Bottle at Harbor Arrival', () => {
  let harness: ReturnType<typeof renderUseGame>;

  beforeEach(() => {
    localStorage.clear();
    harness = renderUseGame();
  });

  afterEach(() => {
    harness.unmount();
  });

  it('sets the Tallyman memo on island entry, matching the pinned per-island pick', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('harbor'));
    expect(harness.current.run?.tallymanMemo).toBe(tallymanMemo(ISLANDS.harbor));
  });

  it('re-entering an island (keepSailing) re-picks the same memo and clears the Bottle slot', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('harbor'));
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true));
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[0]);

    act(() => harness.current.keepSailing());
    expect(harness.current.run?.tallymanMemo).toBe(tallymanMemo(ISLANDS.harbor));
    expect(harness.current.run?.bottleChapter).toBeNull();
  });

  it('increments lifetimeDeliveries by exactly one per completed stop, first-try or not', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('harbor'));
    act(() => harness.current.completeStop(false)); // took a retry — still one delivery
    expect(harness.current.save?.lifetimeDeliveries).toBe(1);
    act(() => harness.current.completeStop(true));
    expect(harness.current.save?.lifetimeDeliveries).toBe(2);
  });

  it('surfaces a Bottle chapter the moment its lifetime-delivery count is reached, even mid-run, and holds it to Harbor Arrival', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('harbor'));
    // Run 1: deliveries 1-4 -> chapter[0] (at: 4) unlocks on the last stop of the run.
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true));
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[0]);

    act(() => harness.current.keepSailing());
    // Run 2: deliveries 5-8 -> nothing unlocks (chapter[1] is at 10, not a run boundary).
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true));
    expect(harness.current.run?.bottleChapter).toBeNull();

    act(() => harness.current.keepSailing());
    // Run 3: delivery 10 lands mid-run (2nd stop) — must surface there, not wait for arrival.
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(true));
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[1]);
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(true));
    expect(harness.current.run?.arrived).toBe(true);
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[1]);
  });

  it('never loses a Bottle chapter to an early "Back to Chart" — it survives to the next Harbor Arrival reached, even on a different island', () => {
    act(() => harness.current.startNew('Test'));
    act(() => harness.current.sailIn('harbor'));
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true)); // deliveries 1-4
    act(() => harness.current.keepSailing());
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true)); // deliveries 5-8

    act(() => harness.current.sailIn('harbor'));
    // Delivery 9, then delivery 10 — chapter[1] (at: 10) unlocks mid-run, on stop 2 of 4.
    act(() => harness.current.completeStop(true));
    act(() => harness.current.completeStop(true));
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[1]);

    // Abandon before this run's own Harbor Arrival — a naive run-only implementation
    // would drop the unlocked chapter here, forever (chapterUnlockedAt never re-fires).
    act(() => harness.current.backToChart());
    expect(harness.current.run).toBeNull();

    // Re-enter a DIFFERENT island; the still-owed chapter must ride along...
    act(() => harness.current.sailIn('cove'));
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[1]);
    // ...and surface at THIS run's Harbor Arrival, without needing another unlock.
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true));
    expect(harness.current.run?.arrived).toBe(true);
    expect(harness.current.run?.bottleChapter).toEqual(BOTTLE_CHAPTERS[1]);

    // And it's consumed — the next run starts owing nothing.
    act(() => harness.current.keepSailing());
    expect(harness.current.run?.bottleChapter).toBeNull();
  });

  it('is keyed purely to the delivery count, never to elapsed time or a session — the same count on a fresh save resolves to the same chapter', () => {
    act(() => harness.current.startNew('A'));
    act(() => harness.current.sailIn('harbor'));
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true));
    const firstChapter = harness.current.run?.bottleChapter;
    expect(firstChapter).not.toBeNull();

    act(() => harness.current.resetGame());
    act(() => harness.current.startNew('B'));
    act(() => harness.current.sailIn('cove'));
    for (let i = 0; i < 4; i++) act(() => harness.current.completeStop(true));
    expect(harness.current.run?.bottleChapter).toEqual(firstChapter);
  });
});
