// Procedural problem generation — no content pipeline, every order is generated.
// Each problem carries enough structure for the island mechanic to STAGE it
// physically (crates, posts, planks), not just print it.

import type { SkillId } from './skills';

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

const ri = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = <T,>(xs: readonly T[]) => xs[ri(0, xs.length - 1)];

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

/** Plausible-mistake distractors: off-by-one-group, neighbor fact, near-miss. */
function makeChoices(answer: number, a: number, b: number): number[] {
  const cands = shuffle([
    answer + a,
    answer - a,
    answer + b,
    answer - b,
    (a + 1) * b,
    a * (b - 1),
    answer + 1,
    answer - 1,
  ]).filter((n) => n > 0 && n !== answer);
  const picked: number[] = [];
  for (const n of cands) {
    if (!picked.includes(n)) picked.push(n);
    if (picked.length === 2) break;
  }
  return shuffle([answer, ...picked]);
}

/** Factor ranges widen with tier. */
const FACTOR_TIERS: [number, number][] = [
  [2, 5],
  [3, 7],
  [4, 9],
];

export function generateProblem(skill: SkillId, tier: number, avoid?: Problem): Problem {
  for (let tries = 0; tries < 10; tries++) {
    const p = generate(skill, tier);
    if (!avoid || p.a !== avoid.a || p.b !== avoid.b) return p;
  }
  return generate(skill, tier);
}

function generate(skill: SkillId, tier: number): Problem {
  switch (skill) {
    case 'equal-groups': {
      // "a crates of b" — keep group count small enough to tap-and-count.
      const [lo, hi] = FACTOR_TIERS[Math.min(tier, 2)];
      const a = ri(2, Math.min(5, hi));
      const b = ri(lo, hi);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b) };
    }
    case 'arrays': {
      // rows × columns on the cargo deck.
      const [lo, hi] = FACTOR_TIERS[Math.min(tier, 2)];
      const a = ri(lo, Math.min(6, hi));
      const b = ri(lo, hi);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b) };
    }
    case 'skip-counting': {
      // Chant the anchor facts: ×2/×5/×10 first, then ×3/×4, then the hard ones.
      const step = pick(([[2, 5, 10], [3, 4, 5], [4, 6, 7, 8, 9]] as const)[Math.min(tier, 2)]);
      const len = tier === 0 ? 3 : 4; // visible run-up before the gap
      const start = ri(1, 3); // begin partway in so it's not always step,2*step,...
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
        choices: makeChoices(answer, 1, step),
      };
    }
    case 'square-facts': {
      const n = tier === 0 ? ri(2, 6) : ri(5, 9);
      return { skill, tier, a: n, b: n, answer: n * n, choices: makeChoices(n * n, n, n) };
    }
    case 'mirror': {
      const [lo, hi] = FACTOR_TIERS[Math.min(tier + 1, 2)];
      const a = ri(lo, hi);
      const b = ri(lo, hi);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b) };
    }
    case 'split': {
      // Orders sized so the smart move is splitting off a ×5 (or ×10 at top tier).
      const a = ri(3, 9);
      const b = tier === 0 ? pick([6, 7, 8]) : tier === 1 ? pick([7, 8, 9]) : pick([11, 12]);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b) };
    }
    case 'division': {
      const [lo, hi] = FACTOR_TIERS[Math.min(tier, 2)];
      const b = ri(lo, hi); // customers
      const q = ri(lo, hi); // each gets
      return { skill, tier, a: q, b, answer: q, choices: makeChoices(q, 1, 2) };
    }
    case 'area-model': {
      const a = ri(3, 9);
      const b = ri(11, tier === 0 ? 15 : 19);
      return { skill, tier, a, b, answer: a * b, choices: makeChoices(a * b, a, b) };
    }
  }
}
