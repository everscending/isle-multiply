# The engine's one-way dependency rule stays a convention

**Status:** accepted (2026-07-28)

`engine/` imports nothing from React, `screens/`, `islands/`, or `ui/`. That property is
what makes ARCHITECTURE §10's central claim true — the same engine can be lifted into a
Node worker for server-side replay — and it is currently upheld by convention alone.

**Decision:** leave it a convention for v1. Do **not** add an import-boundary lint rule.

This is recorded specifically so nobody adds one "helpfully." An agent working a ticket, or
a reviewer reading §3's assertion next to §11's admission, would reasonably conclude the
rule is missing and supply it. It isn't missing; it was declined.

## Considered options

- **`no-restricted-imports` on `src/engine/**`** (rejected): would ban react / screens /
  islands / ui imports and fail the build the moment the boundary is crossed, upgrading an
  interview claim from asserted to demonstrable, for a few lines of config. Rejected on the
  judgement that v1 has one author and a three-day horizon, so the rule would catch nothing
  that review wouldn't.

## Consequences

- **The exposure is real and should be stated rather than hidden:** nothing mechanically
  prevents a future contributor — or an implementer agent working fast — from importing a
  screen into the engine and quietly invalidating the portability claim. ARCHITECTURE §11
  keeps naming this honestly rather than quietly dropping it.
- If the orchestrated build ever runs many implementer lanes over `engine/`, revisit. The
  cost of the rule does not change; the probability of the boundary being crossed does.
- The gate suites (ADR-0003) therefore verify behaviour, not structure. Structure is a
  review concern here.
