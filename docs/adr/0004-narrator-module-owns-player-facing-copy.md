# A narrator module owns player-facing copy; screens never inline strings

**Status:** accepted (2026-07-28)

The build carried two copies of its own voice. `src/content/` holds the STORY.md canon as
typed data — Skip's lines, Tallyman memos, the cargo manifest, the Bottle's chapters — with
**no consumer**. Meanwhile `IslandScreen.tsx` held hardcoded `orderText()` and
`parrotLine()` switch statements, and those placeholder strings were what a child actually
saw. Doc-and-build drift is the standard failure mode for a narrative layer, and this one
had already drifted before the layer shipped.

**Decision:** a pure module, `src/content/narrator.ts`, is the single source of
player-facing copy. Screens import it and hold no literal player-facing strings. The
existing `orderText`/`parrotLine` switches in `IslandScreen.tsx` are deleted, not wrapped.

## Pinned interface

```ts
export function orderLine(problem: Problem, island: IslandDef): string;
export function parrotLine(phase: Phase, problem: Problem): string;
export function tallymanMemo(island: IslandDef): string | null;
export function bottleChapter(lifetimeDeliveries: number): BottleChapter | null;
```

**Selection is seeded by the problem, never random.** `line(lines, seed)` and
`pickCargo(seed)` already exist in `src/content/` and take a seed for exactly this reason.
Deriving the seed from the problem's own fields means the same problem always says the same
thing.

This closes a live bug rather than a hypothetical one: with `Math.random()` selection, a
cargo joke would be re-rolled on every React re-render, so the customer's order could change
wording mid-problem while the child is reading it.

## Considered options

- **React context provider** (rejected): identical behaviour, swappable at runtime, which
  would matter for localization. Rejected because it adds a React dependency to content
  selection for no v1 benefit, and because a pure module preserves the one-way dependency
  rule (ADR-0006 territory) — `narrator.ts` can be unit-tested with no DOM.
- **Leave the inline strings** (rejected): `src/content/` stays a folder nobody imports,
  which is visible to any reviewer within a minute of opening the repo, and it silently
  reverts the 2026-07-28 narrative decision while leaving it asserted in the docs.

## Consequences

- STORY.md remains canon; `src/content/` remains its typed encoding; `narrator.ts` is the
  only bridge between that data and the view. A copy change is a data change.
- Which narrative beats surface, and how often, is specified separately in
  [UX_SPEC.md §7](../../UX_SPEC.md) — four beats: Skip per stop, Tallyman memo on island
  entry, Bottle chapter at Harbor Arrival keyed to lifetime deliveries, crew member on
  island-waking. This ADR fixes the *seam*; the spec fixes the cadence. The pinned interface
  above already covers all four, so neither had to be reopened for the other.
