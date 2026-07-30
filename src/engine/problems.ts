// Procedural problem generation — no content pipeline, every order is generated.
// Each problem carries enough structure for the island mechanic to STAGE it
// physically (crates, posts, planks), not just print it.

import { SKILLS, type SkillId } from './skills';

export interface Problem {
  skill: SkillId;
  tier: number;
  /** groups (or rows / first factor) */
  a: number;
  /** per group (or columns / second factor) */
  b: number;
  answer: number;
  /** For skip-counting: the visible run-up sequence; player supplies the next. */
  sequence?: number[];
  /** Three large answer chips, shuffled, one correct. */
  choices: number[];
}

const ri = (lo: number, hi: number, rng: () => number) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = <T,>(xs: readonly T[], rng: () => number) => xs[ri(0, xs.length - 1, rng)];

function shuffle<T>(xs: T[], rng: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = ri(0, i, rng);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

/** Plausible-mistake distractors: off-by-one-group, neighbor fact, near-miss. */
function makeChoices(answer: number, a: number, b: number, rng: () => number): number[] {
  const cands = shuffle(
    [
      answer + a,
      answer - a,
      answer + b,
      answer - b,
      (a + 1) * b,
      a * (b - 1),
      answer + 1,
      answer - 1,
    ],
    rng,
  ).filter((n) => n > 0 && n !== answer);
  const picked: number[] = [];
  for (const n of cands) {
    if (!picked.includes(n)) picked.push(n);
    if (picked.length === 2) break;
  }
  return shuffle([answer, ...picked], rng);
}

/** Nudges an rng stream so a repeat retry can't just replay the same draws. */
const GOLDEN_CONJUGATE = 0.6180339887498949;
function offsetRng(rng: () => number, offset: number): () => number {
  return () => {
    const v = rng() + offset;
    return v - Math.floor(v);
  };
}

/** Factor ranges widen with tier. */
const FACTOR_TIERS: [number, number][] = [
  [2, 5],
  [3, 7],
  [4, 9],
];

/**
 * Maps a skill's tier to a FACTOR_TIERS band, for skills whose band selection is
 * just "spread evenly across FACTOR_TIERS" (equal-groups, arrays). At 2 tiers
 * that lands on bands 0 and 2 (skipping the middle) so cutting a skill's tier
 * count never caps it below its old top factor — see ticket #35. The Mirror is
 * also 2-tier but has its own intentional offset (skips band 0, not the
 * middle) and deliberately does not use this helper.
 */
function tierBand(skill: SkillId, tier: number): number {
  return SKILLS[skill].tiers <= 2 ? tier * 2 : tier;
}

export function generateProblem(
  skill: SkillId,
  tier: number,
  avoid?: Problem,
  rng: () => number = Math.random,
): Problem {
  for (let tries = 0; tries < 10; tries++) {
    const tryRng = tries === 0 ? rng : offsetRng(rng, tries * GOLDEN_CONJUGATE);
    const p = generate(skill, tier, tryRng);
    if (!avoid || p.a !== avoid.a || p.b !== avoid.b) return p;
  }
  return generate(skill, tier, offsetRng(rng, 10 * GOLDEN_CONJUGATE));
}

function generate(skill: SkillId, tier: number, rng: () => number): Problem {
  switch (skill) {
    case 'equal-groups': {
      // "a crates of b" — keep group count small enough to tap-and-count.
      const [lo, hi] = FACTOR_TIERS[tierBand(skill, tier)];
      const a = ri(2, Math.min(5, hi), rng);
      const b = ri(lo, hi, rng);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b, rng) };
    }
    case 'arrays': {
      // rows × columns on the cargo deck.
      const [lo, hi] = FACTOR_TIERS[tierBand(skill, tier)];
      const a = ri(lo, Math.min(6, hi), rng);
      const b = ri(lo, hi, rng);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b, rng) };
    }
    case 'skip-counting': {
      // Chant the anchor facts: ×2/×5/×10 first, then ×3/×4, then the hard ones.
      const step = pick(
        ([[2, 5, 10], [3, 4, 5], [4, 6, 7, 8, 9]] as const)[Math.min(tier, 2)],
        rng,
      );
      const len = tier === 0 ? 3 : 4; // visible run-up before the gap
      const start = ri(1, 3, rng); // begin partway in so it's not always step,2*step,...
      const sequence = Array.from({ length: len }, (_, i) => (start + i) * step);
      const nextMult = start + len;
      const answer = nextMult * step;
      return {
        skill,
        tier,
        a: nextMult,
        b: step,
        answer,
        sequence,
        choices: makeChoices(answer, 1, step, rng),
      };
    }
    case 'square-facts': {
      const n = tier === 0 ? ri(2, 6, rng) : ri(5, 9, rng);
      return { skill, tier, a: n, b: n, answer: n * n, choices: makeChoices(n * n, n, n, rng) };
    }
    case 'mirror': {
      const [lo, hi] = FACTOR_TIERS[Math.min(tier + 1, 2)];
      const a = ri(lo, hi, rng);
      const b = ri(lo, hi, rng);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b, rng) };
    }
    case 'split': {
      // Orders sized so the smart move is splitting off a ×5 (or ×10 at top tier).
      const a = ri(3, 9, rng);
      const b =
        tier === 0
          ? pick([6, 7, 8], rng)
          : tier === 1
            ? pick([7, 8, 9], rng)
            : pick([11, 12], rng);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b, rng) };
    }
    case 'division': {
      const [lo, hi] = FACTOR_TIERS[Math.min(tier, 2)];
      const b = ri(lo, hi, rng); // customers
      const q = ri(lo, hi, rng); // each gets
      return { skill, tier, a: q, b, answer: q, choices: makeChoices(q, 1, 2, rng) };
    }
    case 'area-model': {
      const a = ri(3, 9, rng);
      const b = ri(11, tier === 0 ? 15 : 19, rng);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b, rng) };
    }
  }
}
