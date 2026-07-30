# Isle Multiply

A K-5 math game for Nerdy (Gauntlet Week 4): grades 4-5 multiplicative reasoning
as an island trade-route adventure. React + TypeScript + Vite; no backend (v1).

**Product stance:** rewards follow demonstrated mastery, never time, streaks, or
grind. There is no score, no coin balance, no streak counter — the game state
**is** the mastery model, not a wrapper around it. See
[ARCHITECTURE.md §1](ARCHITECTURE.md#1-the-thesis) for the full argument against
the loosely-coupled economy-plus-learning-model shape most competitors use.

## What we've built

**Target user:** Kids roughly grades 4-5 (ages ~9-11), playing solo, iPad-first,
no adult help assumed, no login (name picker only). No accounts/multiplayer/
parent dashboard in v1.

**Basic building blocks**
- **Two screens total:** the **World Map / Chart** (a boat's chart — doubles as
  the progress display, not a separate menu) and the **Island play screen**
  (one screen per skill, each with its own minigame).
- **Delivery run** is the session unit: one leg of the route, exactly 4 stops,
  ends at the next harbor. Spiral review isn't a block at the start — roughly
  **1 in 4 problems, at random, throughout the run** is a mastered skill
  ("checking cargo from earlier islands"), so review hides inside deliveries
  instead of gating them.
- **Mastery engine** (~100 lines of TS, the actual product core): per-skill
  state over a prerequisite graph. A skill **tiers up** on 4-of-last-5 correct
  at its current tier; passing the top tier arms a **spaced re-check** a few
  problems later (not immediately — that's the difference between "just
  chained it" and "kept it"). Two consecutive misses **tiers the skill back
  down** one level; missing twice at tier 0 instead **drops the kid back** to
  the weakest unmastered prerequisite — no shame framing either way. Mastered
  skills stay in rotation (**spiral review**) and are **demoted** to
  practicing (same tier) after two review misses.
- **Tiers** are difficulty bands *inside* one skill — independent of a skill's
  `status` (locked → ready → practicing → mastered), which tracks progress
  *through* those bands. Crate Packing's factor range widens from `[2, 5]` at
  tier 0 to `[4, 9]` at its top tier, same mechanic and staging throughout.
  Mastering a harbor skill takes ~9 correct answers of that skill (2 tiers ×
  4-of-5 + 1 re-check); at 4 deliveries per run, waking Harbor of Groups
  (both skills) takes ~20 problems, about five runs.
- **No quiz screens** — problems appear inside the delivery-run play, at the
  moment of motivation, not as isolated tests.
- **Feedback teaches, doesn't punish:** a wrong answer shows the shipment
  short/spilled (the gap *is* the feedback); nothing is taken away; the
  customer waits patiently.
- **Tool rack:** each mastered skill grants a tool (a re-usable ability shown
  on the boat) — tools are never taken away, but a demoted skill's tool shows
  a "worn" state until re-sharpened.

**Skills taught (one per island — the minigame *is* the skill)**

| Island | Skill | What the kid does |
|---|---|---|
| Harbor of Groups | Equal groups + arrays | Drag cargo into equal crates, arrange into rows — sees 3×4 as an array before it's a number sentence |
| Rhythm Reef | Skip counting ×2/×5/×10 | Hops dock posts to a drumbeat landing on multiples |
| Splitwood Mills | Breaking hard facts into anchors (the Split, + Mirror/Squares) | A big order (7×8) gets sawed into two easy sub-orders (7×5 + 7×3), solved and joined |
| Fairshare Cove *(hidden — built, not yet released)* | Division as missing factor | Deals a shipment equally among customers; solves "6 × ? = 24" via the dealt rows |
| *(no island)* | Area model | Stretch goal — not yet built |

**How progression works:** An island **wakes** (lights, mastery glow) only
once *every* skill on it is mastered — Harbor of Groups needs both Crate
Packing and Deck Stacking, not just one — and hands over that island's tool,
permanently usable afterward. There's no letter and no thinning fog: an
unlock surfaces as a line in the Harbor Arrival growth report, and a locked
island renders as a `? ? ?` plate on the Chart until it's reachable. Every
launch opens on a Title screen; a new captain picks a name and steps through
a skippable narrative Prologue before their first run, while a returning
captain taps Continue and lands straight on the Chart with their lit islands
and boat parked at the next stop.

**Current build status:** three sailable v1 islands (Harbor, Reef, Mills) +
Chart screen + mastery engine + harbor-arrival (session-end) summary are
implemented and testable now. Fairshare Cove is fully built but hidden
behind a release flag for now. Not yet built: juice pass (squash-and-stretch,
sound), the animated multi-step island-waking sequence (spec'd, not coded),
and Step 8 kid-lens validation.

## Develop

```
npm install
npm run dev
```

## Art assets

**`public/img/` is committed, and is the source of truth for what ships.** Drop
final artwork straight in — any PNG there is served as-is by dev, build, and
deploy. Nothing regenerates it automatically.

`npm run assets` is an **opt-in** helper that rasterizes the placeholder vectors
in `assets/svg/` into `public/img/` at 1x and 2x. It is deliberately not wired
into `dev` or `build`, because it would overwrite dropped-in artwork.

> Running it overwrites any `public/img/<name>.png` that still has a matching
> `assets/svg/<name>.svg`. When real art replaces a placeholder, move that SVG
> to `assets/svg/_retired/` so the helper stops owning the filename.

See `assets/INVENTORY.md` for the full asset list and `assets/ASSET_PROMPTS.md`
for the hero-art generation prompt pack.

## Scaling to 1M interactions/minute

v1 has no backend by design: `engine/` (mastery, problems, skills) has zero
React dependency, so the exact same `recordResult` function that runs in the
browser on every tap is the function a server-side worker would run to fold
an event log — no rewrite, just a different caller. That property is what
makes the scaling story below a config change rather than a redesign.

1M interactions/min is **~16,700 events/sec**. The learning loop itself never
needs the network — mastery decisions are synchronous, client-side, single-
digit-microsecond function calls — so scaling is a *telemetry* problem, not a
*request/response* one:

- Clients batch attempt events locally and flush on **≤10 events or 60
  seconds, whichever comes first** (plus an immediate flush on
  `visibilitychange`, so backgrounding a tab never stray-loses more than a
  few seconds). At real K-5 pace that's ~5 events/flush, not the full 10.
- A stateless ingest tier validates and writes to a log **partitioned by
  `learnerId`** — the one non-obvious constraint: mastery is a sequential
  state machine, so one learner's events must be processed in order, but
  there's no cross-learner aggregate on the write path, so there's no hot key
  and no distributed transaction anywhere in the design.
- Consumers replay the log through `recordResult`, folding it into a
  single-key learner-state store (`PK = learnerId`); the raw stream also
  lands in a warehouse for item-difficulty and ladder-tuning analysis.
- At ~16,700 events/sec (~120 bytes/event) that batching turns into ~3,300
  requests/sec — a ~5× cut in request *count*, not total bytes; the firehose
  is still ~2 MB/s either way — and a queue plus a handful of autoscaled
  workers covers it, not a fleet.

**This is designed, not built.** No event is emitted by the app today — see
[ADR-0006](docs/adr/0006-telemetry-is-designed-not-built.md) for why a stub
buffer writing to a no-op sink would prove less than the design already does,
and it can't be load-tested anyway. The client-authoritative model is also an
honest trade, not a blind spot: a kid's `Progress` object could be tampered
with client-side, which is fine for a no-stakes practice game and is exactly
why the switch to server-side-replay-as-authoritative is a config change, not
an engine rewrite. Full reasoning, the batching arithmetic, and the target
architecture diagram live in
[ARCHITECTURE.md §10](ARCHITECTURE.md#10-scaling-to-1m-interactionsminute);
candidate post-v1 backend features (shared world state, telemetry ingest,
cross-device resume) that would actually use this shape are tracked in
[ROADMAP.md](ROADMAP.md).
