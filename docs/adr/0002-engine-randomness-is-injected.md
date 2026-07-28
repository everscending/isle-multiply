# Engine randomness is injected, not called directly

**Status:** accepted (2026-07-28)

Two engine functions roll dice: `nextSkill` (which skill to serve) and `generateProblem`
(which factors, and the distractor chips). Both called `Math.random()` directly, which made
them untestable — you cannot assert "it selected the weakest active skill" when the answer
differs every run. `recordResult`, the function that actually decides mastery, rolls no
dice and was already deterministic.

**Decision:** both functions take an optional trailing `rng: () => number = Math.random`.
Production call sites omit it and behave exactly as before; tests pass a scripted sequence
and get identical results every run.

## Pinned interface

Non-relitigable. Every ticket touching these signatures uses exactly this wording:

```ts
export function nextSkill(
  p: Progress,
  islandSkills: SkillId[],
  pinned?: SkillId | null,
  rng?: () => number,
): SkillId;

export function generateProblem(
  skill: SkillId,
  tier: number,
  avoid?: Problem,
  rng?: () => number,
): Problem;
```

`pinned` is from ADR-0001 and is listed here because the two changes land in the same
signature — they must be written once, together, not sequentially by two agents.

## Considered options

- **Keep `Math.random()` and test only `recordResult`** (rejected): defensible, since
  `recordResult` is the highest-value surface. Rejected because selection is where the
  adaptive ramp and spiral review live — the behaviour most likely to be wrong and least
  likely to be noticed by playing, since a subtly bad selection still looks like a normal
  game.

## Consequences

- The default parameter means this is a non-breaking change; no existing call site is
  touched. That is the whole reason it is cheap enough to do under deadline.
- It makes ARCHITECTURE §10's claim ("consumers run the same `recordResult` this repo
  already contains, imported unchanged") literally true for the whole engine rather than
  just the reducer: a server-side replay worker can supply a deterministic RNG.
- Seeded content selection (ADR-0004) uses the *problem* as its seed, not this RNG. The two
  mechanisms are deliberately separate: one is engine randomness, the other is presentation
  stability.
