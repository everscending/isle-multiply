// localStorage persistence — no accounts, no backend (v1). One save per browser.

import { initProgress, type Progress } from './mastery';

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

export function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const save = JSON.parse(raw) as Save;
    if (!save.playerName || !save.progress?.skills) return null;
    return {
      ...save,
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
