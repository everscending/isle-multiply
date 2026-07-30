# The tool seam is pinned, and rack state is derived from one new flag

**Status:** accepted (2026-07-28)

UX_SPEC §6 specifies a *usable* tool rack, and [ADR-0007](0007-tool-use-counts-as-first-try-correct.md)
settled the assessment question it raised. Neither pinned an **interface** — and five
tickets share this seam (the rack chrome, both batches of tool behaviours, and both new
mechanics, which must render tool-transformed state). Writing them against five different
guesses is exactly the failure the pinned-interface rule exists to prevent.

Closing it surfaced a real gap: **the rack cannot render its own specified states.**

## The gap

§6.1 defines three rack states — `unearned` (silhouette), `earned` (full colour), `worn`
(demoted: dulled but fully usable) — and the rule that **nothing is ever removed from the
rack**. Both are underivable from `Progress` as it stands. `SkillState.status` goes
`locked → ready → practicing → mastered`, and a demotion sets it *back* to `practicing`.
After that, a once-mastered skill is indistinguishable from one never mastered, so a
demotion would silently take a tool off the rack — the one thing §6.1 forbids.

## Decision

**1. `SkillState` gains `everMastered?: boolean`.** Set `true` when the `mastered` event
fires; **never cleared**. Rack state is then derived, never stored:

| Derived status | Condition |
|---|---|
| `earned` | `status === 'mastered'` |
| `worn` | `everMastered && status !== 'mastered'` |
| `unearned` | otherwise |

**2. The field is optional and defaulted on read** — `everMastered ?? status === 'mastered'`.
No storage-key bump. ARCHITECTURE §8 reserves the `-v2` bump for changes that would
*misread* an old save; this one cannot. The only loss is that a save whose skill was already
demoted before this shipped shows that tool as `unearned` until it is re-mastered — cosmetic,
self-healing, and strictly better than orphaning every save.

**3. `MechanicProps` gains `activeTool: ToolId | null`.** A mechanic cannot render
transformed state without knowing which tool is active, and ADR-0007 requires every mechanic
to be able to. The shell continues to own the phase machine, the chips, and the engine call.

## Considered options

- **Derive `worn` from `reviewMisses` or a demotion counter** (rejected): both are reset by
  recovery, so the flag would flicker off and the tool would vanish from the rack — the
  failure this ADR exists to prevent.
- **Store rack state directly on `Progress`** (rejected): two sources of truth for the same
  fact, and the first divergence is a bug nobody can reproduce. Derivation is the same choice
  already made for epic completeness and for problem selection.
- **Pass the whole `Progress` into every mechanic** (rejected): widens the mechanic contract
  from "stage one problem" to "know everything", and ARCHITECTURE §7.3 is deliberately narrow
  — one component plus one router branch.

## Pinned interfaces — non-relitigable

```ts
// src/engine/tools.ts — pure, no React import (the §3 one-way rule applies)
export type ToolId = 'crate-grid' | 'skip-drum' | 'mirror' | 'splitter' | 'back-spyglass';
export type ToolStatus = 'unearned' | 'earned' | 'worn';

export interface ToolDef {
  id: ToolId;
  /** Player-facing name (fiction voice — STORY.md is canon). */
  name: string;
  /** Mastering this skill earns the tool. */
  earnedFrom: SkillId;
  /** Skills whose problems this tool can transform. Empty match => inert. */
  appliesTo: SkillId[];
}

export const TOOLS: Record<ToolId, ToolDef>;

/** Derived from Progress on every read. Never stored. */
export function toolStatus(p: Progress, id: ToolId): ToolStatus;

/** False => tapping is inert: a shake, no effect, no penalty, no scolding. */
export function toolApplies(id: ToolId, skill: SkillId): boolean;
```

```ts
// The mechanic contract, superseding ARCHITECTURE §7.3
interface MechanicProps {
  problem: Problem;
  phase: 'staging' | 'asking' | 'teaching' | 'celebrating' | 'revealed';
  activeTool: ToolId | null;
  onStagingDone: () => void;
}
```

## Consequences

- **`recordResult` is still untouched.** `everMastered` is written by the same transition
  that already emits `mastered`; there is no new branch, no "assisted" state, and ADR-0007's
  central claim survives intact.
- **The rack has no state of its own.** It is a pure function of `Progress`, so it cannot
  drift from mastery — which is the product thesis rendered as an implementation constraint.
- **`toolApplies` is the whole inertness rule.** One predicate, used by the rack to decide
  whether a tap does anything. No per-mechanic opt-out list to keep in sync.
- **Every mechanic must accept `activeTool`**, including the two that ship without any
  applicable tool. `HarborOfGroups` and `RhythmReef` take the prop and ignore it until their
  tools land; that keeps one contract rather than two.
- A mechanic that cannot render its problem in transformed form cannot host its tool. That is
  a constraint on mechanic design, restated from ADR-0007 and now enforced by the signature.

**Placement update (ticket #25):** the Chart's rack instance was removed — its `activeTool`
was local `useState` never consumed by anything, so selecting a tool there had no gameplay
effect. This ADR's ruling on rack state (derived, never stored) is unchanged; only where the
rack is *rendered* moved, to `IslandScreen` alone.

**Deferral update (ticket #28):** product decision since #25 — tools are deferred for this
release entirely, not just relocated off the Chart. `IslandScreen`'s rack render, and its local
`activeTool` state, are removed too; `MechanicProps.activeTool` stays pinned exactly as above
and is now always `null`, so every `toolApplies`-gated branch is unreachable until the rack
returns. `toolStatus`, `toolApplies`, `everMastered`, and the rest of this ADR's ruling are
untouched — mastery still tracks tool-earning underneath, there is just no UI surfacing it
anywhere right now.
