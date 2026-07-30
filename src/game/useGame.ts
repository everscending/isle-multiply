// Top-level game state: which screen, the save, and the current delivery run.
// The mastery Progress inside the save is the real model; this hook just
// routes between screens and persists after every answer.

import { useCallback, useState } from 'react';
import { ISLANDS, type IslandId, type SkillId } from '../engine/skills';
import { nextSkill, recordResult, type MasteryEvent, type Progress } from '../engine/mastery';
import { generateProblem, type Problem } from '../engine/problems';
import { loadSave, newSave, writeSave, clearSave, type Save } from '../engine/storage';
import { tallymanMemo, bottleChapter } from '../content/narrator';
import { chapterUnlockedAt, type BottleChapter } from '../content/bottle';

export const STOPS_PER_RUN = 4;

export type Screen =
  | { kind: 'title' }
  | { kind: 'prologue' }
  | { kind: 'chart' }
  | { kind: 'island'; islandId: IslandId };

export interface RunState {
  islandId: IslandId;
  stopIndex: number;
  /** First-try results of completed stops. */
  results: boolean[];
  /** Mastery events accumulated across the run (fuels Orders Cleared). */
  events: MasteryEvent[];
  problem: Problem;
  arrived: boolean;
  /** Chosen once on island entry (UX_SPEC §7) — same island, same memo. */
  tallymanMemo: string | null;
  /** The Bottle chapter unlocked during this run, if any — surfaced at Orders Cleared. */
  bottleChapter: BottleChapter | null;
}

function serveProblem(
  progress: Progress,
  islandId: IslandId,
  pinned: SkillId | null,
  avoid?: Problem,
): Problem {
  const skill: SkillId = nextSkill(progress, ISLANDS[islandId].skills, pinned);
  const s = progress.skills[skill];
  return generateProblem(skill, s.tier, avoid);
}

/** Rehydrates whatever Bottle chapter is still owed to the player, if any. */
function pendingChapter(save: Save): BottleChapter | null {
  return save.pendingBottleChapterAt === null ? null : chapterUnlockedAt(save.pendingBottleChapterAt);
}

export function useGame() {
  const [save, setSave] = useState<Save | null>(() => loadSave());
  const [screen, setScreen] = useState<Screen>({ kind: 'title' });
  const [run, setRun] = useState<RunState | null>(null);
  /** Prerequisite drop-back pin — run state only, never written to Progress/the save. */
  const [pin, setPin] = useState<SkillId | null>(null);

  const persist = useCallback((s: Save) => {
    setSave(s);
    writeSave(s);
  }, []);

  const startNew = useCallback(
    (name: string) => {
      persist(newSave(name));
      setPin(null);
      setScreen({ kind: 'prologue' });
    },
    [persist],
  );

  const continueGame = useCallback(() => setScreen({ kind: 'chart' }), []);

  const resetGame = useCallback(() => {
    clearSave();
    setSave(null);
    setRun(null);
    setPin(null);
    setScreen({ kind: 'title' });
  }, []);

  const sailIn = useCallback(
    (islandId: IslandId) => {
      if (!save) return;
      setRun({
        islandId,
        stopIndex: 0,
        results: [],
        events: [],
        problem: serveProblem(save.progress, islandId, pin),
        arrived: false,
        tallymanMemo: tallymanMemo(ISLANDS[islandId]),
        // A chapter unlocked on an earlier, abandoned run carries forward
        // until it's actually shown — never dropped by leaving mid-run.
        bottleChapter: pendingChapter(save),
      });
      setPin(null);
      setScreen({ kind: 'island', islandId });
    },
    [save, pin],
  );

  /** One delivery finished; first-try correctness is what the engine records. */
  const completeStop = useCallback(
    (firstTry: boolean) => {
      if (!save || !run) return;
      const { progress, events } = recordResult(save.progress, run.problem.skill, firstTry);
      const visited = save.visited.includes(run.islandId)
        ? save.visited
        : [...save.visited, run.islandId];
      const lifetimeDeliveries = save.lifetimeDeliveries + 1;

      const dropBack = events.find(
        (e): e is Extract<MasteryEvent, { type: 'drop-back' }> => e.type === 'drop-back',
      );
      const nextPin = dropBack ? dropBack.to : pin;

      const stopIndex = run.stopIndex + 1;
      const done = stopIndex >= STOPS_PER_RUN;
      // Once a chapter surfaces this run, keep it — a later stop's null must not clear it.
      const chapter = bottleChapter(lifetimeDeliveries) ?? run.bottleChapter;
      // Shown right now if we've arrived; otherwise held in the save so leaving
      // mid-run (Back to Chart) can't lose it — cleared only once it's shown.
      const pendingBottleChapterAt = done ? null : (chapter?.at ?? null);

      persist({ ...save, progress, visited, lifetimeDeliveries, pendingBottleChapterAt });
      setRun({
        ...run,
        stopIndex,
        results: [...run.results, firstTry],
        events: [...run.events, ...events],
        problem: done ? run.problem : serveProblem(progress, run.islandId, nextPin, run.problem),
        arrived: done,
        bottleChapter: chapter,
      });
      // Consumed immediately by the serve above; otherwise held for the next run.
      setPin(done ? nextPin : null);
    },
    [save, run, persist, pin],
  );

  const loadUpAgain = useCallback(() => {
    if (!save || !run) return;
    setRun({
      islandId: run.islandId,
      stopIndex: 0,
      results: [],
      events: [],
      problem: serveProblem(save.progress, run.islandId, pin),
      arrived: false,
      tallymanMemo: tallymanMemo(ISLANDS[run.islandId]),
      // The prior run just showed its pending chapter (cleared in completeStop),
      // so this always starts clean.
      bottleChapter: pendingChapter(save),
    });
    setPin(null);
  }, [save, run, pin]);

  const backToChart = useCallback(() => {
    setRun(null);
    setScreen({ kind: 'chart' });
  }, []);

  return {
    save,
    screen,
    run,
    startNew,
    continueGame,
    resetGame,
    sailIn,
    completeStop,
    loadUpAgain,
    backToChart,
  };
}
