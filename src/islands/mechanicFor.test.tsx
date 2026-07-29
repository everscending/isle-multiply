// Adversarial routing tests: mechanics route by SKILL, never by island
// (ARCHITECTURE §7.3). A `split` problem served on any island must stage at
// the mill — routing by island, so it stages as crates elsewhere, is the
// rejected behaviour.

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { IslandScreen } from '../screens/IslandScreen';
import type { RunState } from '../game/useGame';
import type { Problem } from '../engine/problems';
import { ISLAND_ORDER } from '../engine/skills';
import { initProgress } from '../engine/mastery';
import { mechanicFor } from './mechanicFor';
import { FairshareCove } from './FairshareCove';
import { HarborOfGroups } from './HarborOfGroups';
import { RhythmReef } from './RhythmReef';
import { SplitwoodMills } from './SplitwoodMills';

const problem = (skill: Problem['skill'], a: number, b: number): Problem => ({
  skill,
  tier: 0,
  a,
  b,
  answer: a * b,
  choices: [a * b, a * b + a, a * b - b],
});

const noop = () => {};

const shellHtml = (p: Problem, islandId: RunState['islandId']) =>
  renderToString(
    <IslandScreen
      run={{
        islandId,
        stopIndex: 0,
        results: [],
        events: [],
        problem: p,
        arrived: false,
        tallymanMemo: null,
        bottleChapter: null,
      }}
      progress={initProgress()}
      onStopComplete={noop}
      onKeepSailing={noop}
      onBackToChart={noop}
    />,
  );

describe('the router branches on skill', () => {
  it('split and mirror stage at the mill; the rest keep their mechanics', () => {
    expect(mechanicFor('split')).toBe(SplitwoodMills);
    expect(mechanicFor('mirror')).toBe(SplitwoodMills);
    expect(mechanicFor('skip-counting')).toBe(RhythmReef);
    expect(mechanicFor('division')).toBe(FairshareCove);
    expect(mechanicFor('equal-groups')).toBe(HarborOfGroups);
    expect(mechanicFor('arrays')).toBe(HarborOfGroups);
    expect(mechanicFor('square-facts')).toBe(HarborOfGroups);
  });
});

describe('the shell routes by skill, never by island', () => {
  it('a split problem served on ANY island stages as the sawable stack, never as crates', () => {
    for (const islandId of ISLAND_ORDER) {
      const html = shellHtml(problem('split', 7, 8), islandId);
      expect(html).toContain('mill-stack');
      expect(html).not.toContain('harbor-crate');
      expect(html).not.toContain('reef-drum');
    }
  });

  it('a mirror problem served on ANY island stages at the mill too', () => {
    for (const islandId of ISLAND_ORDER) {
      const html = shellHtml(problem('mirror', 4, 7), islandId);
      expect(html).toContain('mill-mirror');
      expect(html).not.toContain('harbor-crate');
    }
  });

  it('a division problem served on ANY island stages as the dealt-heap, never as crates', () => {
    for (const islandId of ISLAND_ORDER) {
      const html = shellHtml(problem('division', 4, 3), islandId);
      expect(html).toContain('cove-deck');
      expect(html).not.toContain('harbor-crate');
      expect(html).not.toContain('mill-stack');
    }
  });

  it('a spiral-review crate problem served ON the mills island still stages as crates', () => {
    const html = shellHtml(problem('equal-groups', 3, 4), 'mills');
    expect(html).toContain('harbor-crate');
    expect(html).not.toContain('mill-stack');
    expect(html).not.toContain('mill-mirror');
  });

  it('a spiral-review crate problem served ON the cove island still stages as crates', () => {
    const html = shellHtml(problem('equal-groups', 3, 4), 'cove');
    expect(html).toContain('harbor-crate');
    expect(html).not.toContain('cove-deck');
  });
});
