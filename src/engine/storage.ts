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
}

export function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const save = JSON.parse(raw) as Save;
    if (!save.playerName || !save.progress?.skills) return null;
    return { ...save, lifetimeDeliveries: save.lifetimeDeliveries ?? 0 };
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
  return { playerName, progress: initProgress(), visited: [], lifetimeDeliveries: 0 };
}

export function clearSave(): void {
  localStorage.removeItem(KEY);
}
