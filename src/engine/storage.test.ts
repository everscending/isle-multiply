// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { loadSave, newSave, writeSave } from './storage';

const KEY = 'isle-multiply-save-v1';

describe('loadSave', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns null when there is no save', () => {
    expect(loadSave()).toBeNull();
  });

  it('round-trips a fresh save unchanged', () => {
    const save = newSave('Pip');
    writeSave(save);
    expect(loadSave()).toEqual(save);
  });

  /**
   * equal-groups and arrays dropped from 3 tiers to 2 (ticket #35). A save
   * written before that change can hold tier 2 for one of them — out of
   * range for the skill's new top tier (1). Clamp on read, same defaulting
   * pattern as ADR-0008, so the save stays playable with no storage-key bump.
   */
  it('clamps a stale tier above the skill\'s new top tier down on read', () => {
    const save = newSave('Pip');
    save.progress.skills['equal-groups'] = {
      ...save.progress.skills['equal-groups'],
      status: 'mastered',
      tier: 2,
    };
    localStorage.setItem(KEY, JSON.stringify(save));

    const loaded = loadSave();
    expect(loaded?.progress.skills['equal-groups'].tier).toBe(1);
  });

  it('leaves an in-range tier untouched', () => {
    const save = newSave('Pip');
    save.progress.skills['split'] = { ...save.progress.skills['split'], tier: 2 };
    localStorage.setItem(KEY, JSON.stringify(save));

    const loaded = loadSave();
    expect(loaded?.progress.skills['split'].tier).toBe(2);
  });
});
