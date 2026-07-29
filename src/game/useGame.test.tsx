// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGame } from './useGame';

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
