import { describe, expect, it } from 'vitest';
import {
  orderLine,
  parrotLine,
  tallymanMemo,
  bottleChapter,
  bottleAttribution,
  growthLine,
  growthReport,
  arrivalSummary,
  deliveryProgressLabel,
  chartRungsProgressLine,
  islandRungsLabel,
  CHART_BUTTON,
  RETRY_BUTTON,
  ORDERS_CLEARED_TITLE,
  LOAD_UP_AGAIN_BUTTON,
  BACK_TO_CHART_BUTTON,
  STEADY_SAILING_LINE,
  TALLYMAN_LABEL,
  BOTTLE_LABEL,
  TITLE_TAGLINE,
  CHART_NO_PROGRESS_LINE,
  PREMISE_BEATS,
  GOAL,
  WHOS_WHO_ENTRIES,
  type Phase,
} from './narrator';
import { SKIP, TALLYMAN, TALLYMAN_MEMOS, PREMISE, GOAL_LINE, WHOS_WHO } from './characters';
import { CARGO } from './cargo';
import { BOTTLE_CHAPTERS } from './bottle';
import { ISLANDS, SKILLS, type SkillId } from '../engine/skills';
import type { Problem } from '../engine/problems';
import type { MasteryEvent } from '../engine/mastery';

const PHASES: Phase[] = ['staging', 'asking', 'teaching', 'celebrating', 'revealed'];
const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

function problemFor(skill: SkillId, overrides: Partial<Problem> = {}): Problem {
  const base: Problem = { skill, tier: 1, a: 4, b: 7, answer: 28, choices: [24, 28, 32] };
  if (skill === 'skip-counting') base.sequence = [7, 14, 21, 28];
  return { ...base, ...overrides };
}

const WORD_LIMIT = 25;
const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

// growthLine no longer handles 'unlocked' — see the `growthReport` describe block below,
// which covers that event's three-way disambiguation and reef-style grouping instead.
const ONE_EVENT_PER_TYPE: Exclude<MasteryEvent, { type: 'unlocked' }>[] = [
  { type: 'tier-up', skill: 'equal-groups', tier: 1 },
  { type: 'recheck-armed', skill: 'equal-groups' },
  { type: 'mastered', skill: 'equal-groups' },
  { type: 'tier-down', skill: 'equal-groups', tier: 0 },
  { type: 'drop-back', skill: 'equal-groups', to: 'equal-groups' },
  { type: 'demoted', skill: 'equal-groups' },
];

describe('narrator determinism', () => {
  it('parrotLine is identical across repeated calls for the same problem and phase (re-render safe)', () => {
    for (const skill of SKILL_IDS) {
      const problem = problemFor(skill);
      for (const phase of PHASES) {
        const first = parrotLine(phase, problem);
        for (let i = 0; i < 10; i++) {
          expect(parrotLine(phase, problem)).toBe(first);
        }
      }
    }
  });

  it('parrotLine is identical for two structurally-equal-but-distinct problem objects', () => {
    const a = problemFor('equal-groups');
    const b = problemFor('equal-groups');
    expect(a).not.toBe(b); // distinct objects, same shape
    for (const phase of PHASES) {
      expect(parrotLine(phase, a)).toBe(parrotLine(phase, b));
    }
  });

  it('orderLine is identical across repeated calls for the same problem and island', () => {
    const problem = problemFor('division');
    const island = ISLANDS.cove;
    const first = orderLine(problem, island);
    for (let i = 0; i < 10; i++) {
      expect(orderLine(problem, island)).toBe(first);
    }
  });

  it('never calls Math.random — selection is a pure function of the problem', () => {
    // Two calls made from genuinely different Math.random states must still agree.
    const originalRandom = Math.random;
    try {
      const problem = problemFor('mirror');
      Math.random = () => 0;
      const a = parrotLine('staging', problem);
      Math.random = () => 0.999999;
      const b = parrotLine('staging', problem);
      expect(a).toBe(b);
    } finally {
      Math.random = originalRandom;
    }
  });
});

describe('parrotLine content', () => {
  it('is silent during staging — the mechanic hint carries the instruction there (ticket #26)', () => {
    for (const skill of SKILL_IDS) {
      expect(parrotLine('staging', problemFor(skill))).toBe('');
    }
  });

  it('draws asking lines from SKIP.askingSkipCount for skip-counting, SKIP.asking otherwise', () => {
    expect(SKIP.askingSkipCount).toContain(parrotLine('asking', problemFor('skip-counting')));
    expect(SKIP.asking).toContain(parrotLine('asking', problemFor('equal-groups')));
  });

  it('draws the teaching line from SKIP.teaching for skills with a visual running total', () => {
    expect(SKIP.teaching).toContain(parrotLine('teaching', problemFor('equal-groups')));
    expect(SKIP.teaching).toContain(parrotLine('teaching', problemFor('skip-counting')));
  });

  it('teaching is a pinned line for split/mirror — Splitwood Mills has no visual running total', () => {
    expect(parrotLine('teaching', problemFor('split'))).toBe(
      'See the two piles? Add their prices together!',
    );
    expect(parrotLine('teaching', problemFor('mirror'))).toBe(
      'Turned on its side it holds just the same — climb the counts!',
    );
  });

  it('celebrating states the resolved equation, flavored with a SKIP.correct line', () => {
    const problem = problemFor('split', { a: 4, b: 7, answer: 28 });
    const text = parrotLine('celebrating', problem);
    expect(text).toContain('4 × 7 = 28');
    expect(SKIP.correct.some((l) => text.endsWith(l))).toBe(true);
  });

  it('revealed states the answer, flavored with a SKIP.revealed line', () => {
    const problem = problemFor('split', { answer: 28 });
    const text = parrotLine('revealed', problem);
    expect(text).toContain('It was 28.');
    expect(SKIP.revealed.some((l) => text.endsWith(l))).toBe(true);
  });
});

describe('orderLine content', () => {
  it('includes both operands', () => {
    const problem = problemFor('equal-groups', { a: 3, b: 6, answer: 18 });
    const text = orderLine(problem, ISLANDS.harbor);
    expect(text).toContain('3');
    expect(text).toContain('6');
  });

  it('names a good from the cargo manifest for goods-bearing skills', () => {
    for (const skill of ['equal-groups', 'arrays', 'square-facts', 'division'] as SkillId[]) {
      const text = orderLine(problemFor(skill), ISLANDS.harbor);
      expect(CARGO.some((good) => text.includes(good))).toBe(true);
    }
  });

  it('can name a different good for the same problem on a different island (spiral review)', () => {
    const problem = problemFor('equal-groups', { a: 5, b: 9, answer: 45 });
    const onHarbor = orderLine(problem, ISLANDS.harbor);
    const onCove = orderLine(problem, ISLANDS.cove);
    // Not guaranteed to differ for every seed, but across the full island set at
    // least one must — otherwise `island` is decorative, not load-bearing.
    const texts = Object.values(ISLANDS).map((island) => orderLine(problem, island));
    expect(new Set(texts).size).toBeGreaterThan(1);
    expect(onHarbor.length).toBeGreaterThan(0);
    expect(onCove.length).toBeGreaterThan(0);
  });

  it('produces well-formed text for every skill', () => {
    for (const skill of SKILL_IDS) {
      const text = orderLine(problemFor(skill), ISLANDS.harbor);
      expect(text.length).toBeGreaterThan(0);
    }
  });
});

describe('tallymanMemo', () => {
  it('is deterministic per island', () => {
    const first = tallymanMemo(ISLANDS.mills);
    for (let i = 0; i < 5; i++) {
      expect(tallymanMemo(ISLANDS.mills)).toBe(first);
    }
  });

  it('returns one of the canon memos', () => {
    const text = tallymanMemo(ISLANDS.reef);
    expect(TALLYMAN_MEMOS.map((m) => m.text)).toContain(text);
  });
});

describe('bottleChapter', () => {
  it('returns null when the count matches no chapter', () => {
    expect(bottleChapter(0)).toBeNull();
    expect(bottleChapter(5)).toBeNull();
  });

  it('returns the chapter that unlocks at an exact delivery count', () => {
    const first = BOTTLE_CHAPTERS[0];
    expect(bottleChapter(first.at)).toEqual(first);
  });

  it('fires only once — one past the unlock count is null again', () => {
    const first = BOTTLE_CHAPTERS[0];
    expect(bottleChapter(first.at + 1)).toBeNull();
  });

  it('is keyed purely to the delivery count — the same count always resolves to the same chapter', () => {
    // No Date, no timer, no session id involved: calling it a hundred times with
    // the same number must never drift, which is what "never keyed to elapsed
    // days" cashes out to at the function-signature level.
    for (const chapter of BOTTLE_CHAPTERS) {
      for (let i = 0; i < 5; i++) {
        expect(bottleChapter(chapter.at)).toEqual(chapter);
      }
    }
  });
});

describe('bottleAttribution', () => {
  it('formats the chapter’s own signature, never a screen literal', () => {
    for (const chapter of BOTTLE_CHAPTERS) {
      expect(bottleAttribution(chapter)).toBe(`— ${chapter.signature}`);
    }
  });
});

describe('TALLYMAN_LABEL', () => {
  it('is the Tallyman’s canon name, not a screen literal', () => {
    expect(TALLYMAN_LABEL).toBe(TALLYMAN.name);
  });
});

describe('TITLE_TAGLINE', () => {
  it('states the player’s position, not an unattributed villain quote', () => {
    expect(TITLE_TAGLINE).not.toBe(TALLYMAN.decree);
    expect(TITLE_TAGLINE.length).toBeGreaterThan(0);
  });
});

describe('CHART_NO_PROGRESS_LINE', () => {
  it('does not assert the retired "islands fell asleep" premise', () => {
    expect(CHART_NO_PROGRESS_LINE).not.toMatch(/asleep/i);
  });
});

describe('chartRungsProgressLine (ticket #34)', () => {
  it('states the true rung tally rather than "0 skills"', () => {
    expect(chartRungsProgressLine(2, 20)).toContain('2 of 20');
    expect(chartRungsProgressLine(2, 20)).not.toMatch(/0 (of|skills)/);
  });
});

describe('islandRungsLabel (ticket #34)', () => {
  it('renders "earned of total"', () => {
    expect(islandRungsLabel(2, 8)).toBe('2 of 8');
    expect(islandRungsLabel(0, 6)).toBe('0 of 6');
    expect(islandRungsLabel(6, 6)).toBe('6 of 6');
  });
});

describe('PREMISE_BEATS', () => {
  it('re-exports characters.ts PREMISE verbatim', () => {
    expect(PREMISE_BEATS).toEqual(PREMISE);
  });

  it('has at least one beat each for the narrator, the Tallyman, and Skip', () => {
    expect(PREMISE_BEATS.some((b) => b.speaker === null)).toBe(true);
    expect(PREMISE_BEATS.some((b) => b.speaker === TALLYMAN.name)).toBe(true);
    expect(PREMISE_BEATS.some((b) => b.speaker === SKIP.name)).toBe(true);
  });

  it('states the Decree verbatim, attributed to the Tallyman', () => {
    const decreeBeat = PREMISE_BEATS.find((b) => b.speaker === TALLYMAN.name);
    expect(decreeBeat?.text).toBe(TALLYMAN.decree);
  });

  it('does not hint at STORY.md §2’s reveal (the Tallyman cannot multiply)', () => {
    for (const beat of PREMISE_BEATS) {
      expect(beat.text.toLowerCase()).not.toContain('multiply');
    }
  });
});

describe('GOAL', () => {
  it('re-exports characters.ts GOAL_LINE verbatim', () => {
    expect(GOAL).toBe(GOAL_LINE);
  });

  it('is non-empty', () => {
    expect(GOAL.length).toBeGreaterThan(0);
  });
});

describe('WHOS_WHO_ENTRIES', () => {
  it('re-exports characters.ts WHOS_WHO verbatim', () => {
    expect(WHOS_WHO_ENTRIES).toEqual(WHOS_WHO);
  });

  it('has one entry each for the Tallyman and Skip', () => {
    expect(WHOS_WHO_ENTRIES.map((e) => e.name).sort()).toEqual([SKIP.name, TALLYMAN.name].sort());
  });

  it('does not hint at STORY.md §2’s reveal', () => {
    for (const entry of WHOS_WHO_ENTRIES) {
      expect(entry.text.toLowerCase()).not.toContain('multiply');
    }
  });
});

describe('growthLine', () => {
  it('names the skill in every event type', () => {
    for (const event of ONE_EVENT_PER_TYPE) {
      expect(growthLine(event).text).toContain(SKILLS[event.skill].name);
    }
  });

  it('classifies mastered as gold, regressions as down, everything else as up', () => {
    expect(growthLine({ type: 'mastered', skill: 'equal-groups' }).kind).toBe('gold');
    expect(growthLine({ type: 'tier-down', skill: 'equal-groups', tier: 0 }).kind).toBe('down');
    expect(growthLine({ type: 'drop-back', skill: 'equal-groups', to: 'equal-groups' }).kind).toBe('down');
    expect(growthLine({ type: 'demoted', skill: 'equal-groups' }).kind).toBe('down');
    expect(growthLine({ type: 'tier-up', skill: 'equal-groups', tier: 1 }).kind).toBe('up');
    expect(growthLine({ type: 'recheck-armed', skill: 'equal-groups' }).kind).toBe('up');
  });
});

describe('growthReport', () => {
  it('renders every non-unlocked event 1:1 via growthLine, regardless of current island', () => {
    const report = growthReport(ONE_EVENT_PER_TYPE, 'harbor');
    expect(report).toEqual(ONE_EVENT_PER_TYPE.map((e) => growthLine(e)));
  });

  it('names a same-island unlock as a new order at THIS harbor', () => {
    const report = growthReport([{ type: 'unlocked', skill: 'arrays', islandOpened: null }], 'harbor');
    expect(report).toEqual([{ text: `New order at this harbor: ${SKILLS.arrays.name} ▲`, kind: 'up' }]);
  });

  it('names an unlock on a different, already-open island by that island’s name', () => {
    const report = growthReport(
      [{ type: 'unlocked', skill: 'square-facts', islandOpened: null }],
      'harbor',
    );
    expect(report).toEqual([
      { text: `New order at ${ISLANDS.reef.name}: ${SKILLS['square-facts'].name} ▲`, kind: 'up' },
    ]);
  });

  it('renders a newly-opened island as one grouped header, not one "new waters" line per skill', () => {
    const report = growthReport(
      [
        { type: 'unlocked', skill: 'skip-counting', islandOpened: 'reef' },
        { type: 'unlocked', skill: 'square-facts', islandOpened: null },
      ],
      'harbor',
    );
    expect(report).toEqual([
      { text: `NEW WATERS OPEN: ${ISLANDS.reef.name}`, kind: 'up' },
      { text: `${SKILLS['skip-counting'].name} ▲`, kind: 'up' },
      { text: `${SKILLS['square-facts'].name} ▲`, kind: 'up' },
    ]);
  });

  it('gives the "new waters" header kind "up", never "gold" — gold is reserved for an island waking', () => {
    const report = growthReport([{ type: 'unlocked', skill: 'skip-counting', islandOpened: 'reef' }], 'harbor');
    expect(report[0].kind).toBe('up');
  });

  it('does not fold a same-harbor unlock into a following different island’s header', () => {
    const report = growthReport(
      [
        { type: 'unlocked', skill: 'arrays', islandOpened: null },
        { type: 'unlocked', skill: 'skip-counting', islandOpened: 'reef' },
      ],
      'harbor',
    );
    expect(report).toEqual([
      { text: `New order at this harbor: ${SKILLS.arrays.name} ▲`, kind: 'up' },
      { text: `NEW WATERS OPEN: ${ISLANDS.reef.name}`, kind: 'up' },
      { text: `${SKILLS['skip-counting'].name} ▲`, kind: 'up' },
    ]);
  });
});

describe('the ~25-word voice rule (a general rule, not a fixed example list)', () => {
  it('holds for every static SKIP line', () => {
    const allLines = [
      ...SKIP.staging,
      ...SKIP.asking,
      ...SKIP.askingSkipCount,
      ...SKIP.teaching,
      ...SKIP.correct,
      ...SKIP.revealed,
    ];
    for (const line of allLines) {
      expect(wordCount(line)).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });

  it('holds for every Tallyman memo', () => {
    for (const memo of TALLYMAN_MEMOS) {
      expect(wordCount(memo.text)).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });

  it('holds for every Bottle chapter', () => {
    for (const chapter of BOTTLE_CHAPTERS) {
      expect(wordCount(chapter.text)).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });

  it('holds for orderLine, across every skill and every island', () => {
    for (const skill of SKILL_IDS) {
      for (const island of Object.values(ISLANDS)) {
        expect(wordCount(orderLine(problemFor(skill), island))).toBeLessThanOrEqual(WORD_LIMIT);
      }
    }
  });

  it('holds for parrotLine, across every skill and every phase', () => {
    for (const skill of SKILL_IDS) {
      for (const phase of PHASES) {
        expect(wordCount(parrotLine(phase, problemFor(skill)))).toBeLessThanOrEqual(WORD_LIMIT);
      }
    }
  });

  it('holds for growthLine, growthReport, and the static chrome strings', () => {
    for (const event of ONE_EVENT_PER_TYPE) {
      expect(wordCount(growthLine(event).text)).toBeLessThanOrEqual(WORD_LIMIT);
    }
    const groupedUnlocks = growthReport(
      [
        { type: 'unlocked', skill: 'arrays', islandOpened: null },
        { type: 'unlocked', skill: 'skip-counting', islandOpened: 'reef' },
        { type: 'unlocked', skill: 'square-facts', islandOpened: null },
      ],
      'harbor',
    );
    for (const line of groupedUnlocks) {
      expect(wordCount(line.text)).toBeLessThanOrEqual(WORD_LIMIT);
    }
    for (const s of [
      CHART_BUTTON,
      RETRY_BUTTON,
      ORDERS_CLEARED_TITLE,
      LOAD_UP_AGAIN_BUTTON,
      BACK_TO_CHART_BUTTON,
      STEADY_SAILING_LINE,
      TALLYMAN_LABEL,
      BOTTLE_LABEL,
      TITLE_TAGLINE,
      CHART_NO_PROGRESS_LINE,
      GOAL,
      deliveryProgressLabel(3, 5),
      arrivalSummary(4, 5, ISLANDS.harbor.name),
      chartRungsProgressLine(2, 20),
      islandRungsLabel(2, 8),
    ]) {
      expect(wordCount(s)).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });

  it('holds for every PREMISE beat', () => {
    for (const beat of PREMISE_BEATS) {
      expect(wordCount(beat.text)).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });

  it('holds for every WHOS_WHO entry', () => {
    for (const entry of WHOS_WHO_ENTRIES) {
      expect(wordCount(entry.text)).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });

  it('holds for bottleAttribution, across every chapter', () => {
    for (const chapter of BOTTLE_CHAPTERS) {
      expect(wordCount(bottleAttribution(chapter))).toBeLessThanOrEqual(WORD_LIMIT);
    }
  });
});
