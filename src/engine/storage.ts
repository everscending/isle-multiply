// localStorage persistence — no accounts, no backend (v1). One save per browser.

import { initProgress, type Progress } from './mastery';
import { SKILLS, type SkillId } from './skills';

const KEY = 'isle-multiply-save-v1';

export interface Save {
  playerName: string;
  progress: Progress;
  /** Islands the player has completed at least one delivery run on. */
  visited: string[];
  /** Total deliveries completed, ever — keys the Bottle, never elapsed days. */
  lifetimeDeliveries: number;
  /**
   * The `at` of a Bottle chapter that unlocked but hasn't been shown at a
   * Harbor Arrival yet. Persisted (not run-only state) so leaving mid-run —
   * via "Back to Chart" — can never lose it; it carries into whichever run
   * next reaches an arrival, then is cleared.
   */
  pendingBottleChapterAt: number | null;
}

/**
 * An old save can hold a tier that no longer exists if a skill's tier count
 * was lowered after the save was written (see ticket #35). Clamp on read —
 * same defaulting pattern as ADR-0008 — so no storage-key bump is needed.
 */
function clampTiers(progress: Progress): Progress {
  const skills = { ...progress.skills };
  for (const id of Object.keys(skills) as SkillId[]) {
    const maxTier = SKILLS[id].tiers - 1;
    if (skills[id].tier > maxTier) {
      skills[id] = { ...skills[id], tier: maxTier };
    }
  }
  return { ...progress, skills };
}

export function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const save = JSON.parse(raw) as Save;
    if (!save.playerName || !save.progress?.skills) return null;
    return {
      ...save,
      progress: clampTiers(save.progress),
      lifetimeDeliveries: save.lifetimeDeliveries ?? 0,
      pendingBottleChapterAt: save.pendingBottleChapterAt ?? null,
    };
  } catch {
    return null;
  }
}

export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage full/blocked: the session still plays, it just won't persist.
  }
}

export function newSave(playerName: string): Save {
  return {
    playerName,
    progress: initProgress(),
    visited: [],
    lifetimeDeliveries: 0,
    pendingBottleChapterAt: null,
  };
}

export function clearSave(): void {
  localStorage.removeItem(KEY);
}
