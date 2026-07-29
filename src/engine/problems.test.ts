import { describe, expect, it } from 'vitest';
import { generateProblem } from './problems';

/** Deterministic rng from a fixed sequence, cycling once exhausted. */
function fromSequence(seq: number[]): () => number {
  let i = 0;
  return () => seq[i++ % seq.length];
}

describe('generateProblem', () => {
  it('is deterministic for a given rng sequence', () => {
    const seq = [0.1, 0.9, 0.3, 0.7, 0.2, 0.5, 0.8, 0.4];
    const a = generateProblem('equal-groups', 1, undefined, fromSequence(seq));
    const b = generateProblem('equal-groups', 1, undefined, fromSequence(seq));
    expect(a).toEqual(b);
  });

  it('rejects returning a problem equal to avoid, even under an adversarial constant rng', () => {
    const constant = () => 0;
    const avoid = generateProblem('equal-groups', 0, undefined, constant);
    const result = generateProblem('equal-groups', 0, avoid, constant);
    expect(result.a === avoid.a && result.b === avoid.b).toBe(false);
  });

  it('rejects returning a problem equal to avoid for a skill with a narrow factor range', () => {
    const constant = () => 0;
    const avoid = generateProblem('square-facts', 0, undefined, constant);
    const result = generateProblem('square-facts', 0, avoid, constant);
    expect(result.a === avoid.a && result.b === avoid.b).toBe(false);
  });

  it('defaults rng to Math.random and still returns a well-formed problem', () => {
    const p = generateProblem('division', 1);
    expect(p.choices).toHaveLength(3);
    expect(p.choices).toContain(p.answer);
  });
});
