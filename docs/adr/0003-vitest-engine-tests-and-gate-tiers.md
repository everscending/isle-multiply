# Vitest for engine unit tests; the production build is the UI gate

**Status:** accepted (2026-07-28)

The repo had zero tests. The orchestrated build assigns every ticket a risk tier that
selects a gate suite, so `tickets` cannot be written until the tier→command map exists.

**Decision:** Vitest (Vite-native, no extra toolchain), covering `engine/` only. No
Playwright, no component tests. The `ui` tier's extra assurance comes from the production
build — `tsc -b && vite build` — which already fails the deploy on a type error.

## Tier → command map

The bootstrap epic writes this into `.orchestrator.yml` and a repo-resident
`scripts/gate.sh <tier>` that CI and the wave both invoke. Recorded here so the
ticket-writer can assign tiers without another round trip. **The orchestrator never writes
`.orchestrator.yml`** — it is human-owned config.

```yaml
gates:
  docs:  ["npm run lint"]
  logic: ["npm run lint", "npm run test"]
  api:   ["npm run lint", "npm run test"]
  ui:    ["npm run lint", "npm run test", "npm run build"]
```

`api` duplicates `logic` deliberately: v1 has no backend and no API surface, so the tier
exists only to keep the fixed tier vocabulary intact.

## Test coverage that must exist

One test per transition in ARCHITECTURE §5.2, because these are the product's actual rules
and the four constants defining them are the thing most likely to be tuned under pressure:

- tier up on 4-of-last-5 at the current tier; **not** on 3-of-5
- spaced re-check arms at top tier, and does **not** resolve before `RECHECK_GAP` elapses
- re-check correct → `mastered`; re-check wrong → back to earning the window, not demoted
- tier down on 2 consecutive misses; drop-back emitted at tier 0 instead
- demotion after 2 consecutive review misses while mastered
- `prereqSatisfied` is true at `practicing` tier ≥ 1, not only at `mastered`
- a pinned drop-back skill (ADR-0001) outranks spiral review

## Considered options

- **Vitest + Playwright smoke on an iPad viewport** (rejected for v1): would directly
  evidence "works on iPad Safari" from the definition of done. Rejected on cost — ~3.5h
  against a Wednesday deadline, nearly all of it rig rather than coverage. iPad Safari gets
  verified by hand instead, which is honest for a single-screen game.
- **No tests; gate on lint + build** (rejected): fastest, but it forfeits the strongest
  engineering answer available. The mastery engine is a pure reducer with a documented rule
  table — the most testable and most consequential code in the repo. ARCHITECTURE §11
  already names its absence as the first thing to fix.

## Consequences

- Gate values are literal shell commands, not abstract tokens, per the canonical config
  schema. A token like `unit` would need a resolver that does not exist.
- Adding Vitest adds one dev dependency and a `test` script. It does not change the
  production bundle.
