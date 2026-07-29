// Top-level game state: which screen, the save, and the current delivery run.
// The mastery Progress inside the save is the real model; this hook just
// routes between screens and persists after every answer.

import { useCallback, useState } from 'react';
import { ISLANDS, type IslandId, type SkillId } from '../engine/skills';
import { nextSkill, recordResult, type MasteryEvent, type Progress } from '../engine/mastery';
import { generateProblem, type Problem } from '../engine/problems';
import { loadSave, newSave, writeSave, clearSave, type Save } from '../engine/storage';

export const STOPS_PER_RUN = 4;

export type Screen =
  | { kind: 'title' }
  | { kind: 'chart' }
  | { kind: 'island'; islandId: IslandId };

export interface RunState {
  islandId: IslandId;
  stopIndex: number;
  /** First-try results of completed stops. */
  results: boolean[];
  /** Mastery events accumulated across the run (fuels Harbor Arrival). */
  events: MasteryEvent[];
  problem: Problem;
  arrived: boolean;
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
      setScreen({ kind: 'chart' });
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
      persist({ ...save, progress, visited });

      const dropBack = events.find(
        (e): e is Extract<MasteryEvent, { type: 'drop-back' }> => e.type === 'drop-back',
      );
      const nextPin = dropBack ? dropBack.to : pin;

      const stopIndex = run.stopIndex + 1;
      const done = stopIndex >= STOPS_PER_RUN;
      setRun({
        ...run,
        stopIndex,
        results: [...run.results, firstTry],
        events: [...run.events, ...events],
        problem: done ? run.problem : serveProblem(progress, run.islandId, nextPin, run.problem),
        arrived: done,
      });
      // Consumed immediately by the serve above; otherwise held for the next run.
      setPin(done ? nextPin : null);
    },
    [save, run, persist, pin],
  );

  const keepSailing = useCallback(() => {
    if (!save || !run) return;
    setRun({
      islandId: run.islandId,
      stopIndex: 0,
      results: [],
      events: [],
      problem: serveProblem(save.progress, run.islandId, pin),
      arrived: false,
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
    keepSailing,
    backToChart,
  };
}
