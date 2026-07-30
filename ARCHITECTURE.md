# ARCHITECTURE.md — Isle Multiply

How the game is built, why it's built this way, and how it would scale to 1M
interactions/minute. Companion to [PRD.md](PRD.md)
(what and why), [PLANNING.md](PLANNING.md) (decision log), and
[STORY.md](STORY.md) (narrative canon).

Audience: an engineer reading the repo cold, and the Nerdy interview panel.

---

## 1. The thesis

> **The game state IS the mastery model, not a wrapper around it.**

Most math games keep two parallel state machines: a learning model (skills,
levels, correctness) and a game economy (coins, streaks, pets), loosely coupled
by a rewards table. That coupling is where Prodigy's incentive system goes
wrong — you can grind the economy without moving the model.

Here there is exactly one authoritative object, `Progress`, and every visible
thing derives from it as a pure function:

| What the player sees | Derived from |
|---|---|
| Which islands are sailable | `skills[*].status !== 'locked'` |
| Which islands are lit gold ("awake") | every island skill `status === 'mastered'` |
| Problem difficulty | `skills[id].tier` |
| Which problem comes next | `nextSkill(progress, island.skills)` |
| The Harbor Arrival growth report | `MasteryEvent[]` emitted by the last run |
| Which islands appear on the Chart at all | `IslandDef.released` |
| Which visible islands are fogged (locked) | prerequisite graph position |
| Tools on the rack | prerequisite graph position |

There is no score, no coin balance, no streak counter — deliberately. Nothing
exists that could be earned without moving the model.

The architectural consequence: **the engine is the product**, the React tree is
a renderer, and the engine must be independently testable, serializable, and
portable off the client. Sections 3–5 are about keeping it that way.

---

## 2. System shape (v1)

v1 is a static SPA. No backend, no accounts, no network calls at runtime.

```mermaid
flowchart TB
  subgraph browser["Browser (the entire runtime)"]
    direction TB
    UI["React view layer<br/>screens · islands · Stage"]
    HOOK["useGame()<br/>screen routing + run state"]
    ENG["engine/<br/>mastery · problems · skills"]
    CNT["content/<br/>typed story data"]
    LS[("localStorage<br/>isle-multiply-save-v1")]
    UI <--> HOOK
    HOOK --> ENG
    UI --> CNT
    HOOK --> LS
  end
  CDN["Static host (Railway / any CDN)<br/>index.html + hashed JS/CSS + PNGs"] -->|"one cold load"| browser
```

Why this shape:

- **Zero server latency in the learning loop.** A K-5 kid taps an answer chip;
  feedback must be instant. Every mastery decision is a synchronous pure
  function call, single-digit microseconds.
- **Zero deploy risk.** Static assets on a CDN is the most boring, most
  available deployment that exists. There is no database to migrate the night
  before an on-site.
- **It's already the right shape for scale.** Section 10 shows that going to
  1M interactions/min changes the *telemetry* path, not the *play* path.

---

## 3. Module map

```
src/
  main.tsx            10   React root
  App.tsx             38   screen switch (title | chart | island)
  game/
    useGame.ts       131   ← the only stateful orchestrator
  engine/                      ← pure, UI-free, no React imports
    skills.ts         85   skill DAG + island definitions (the taxonomy)
    mastery.ts       191   the mastery state machine (the product)
    problems.ts      129   procedural problem generation
    storage.ts        40   localStorage save/load
  screens/
    TitleScreen.tsx   61   name picker / continue
    ChartScreen.tsx  122   the map = the progress display = level select
    IslandScreen.tsx 258   shared island shell + Harbor Arrival overlay
  islands/                     ← pluggable mechanics, one per skill family
    HarborOfGroups.tsx 77  tap-to-load equal groups / arrays / squares
    RhythmReef.tsx     91  skip-counting hop sequence
  content/                     ← story as typed data, never as JSX strings
    characters.ts    159   Skip, the Tallyman, the island crew
    cargo.ts          36   absurd cargo manifest
    bottle.ts         35   serialized Bottle chapters, keyed to delivery count
  ui/
    Stage.tsx         52   fixed 1280×800 stage, scale-to-fit
  styles/
    tokens.css             design system: palette, paper components, motion
    screens.css            per-screen layout
```

**The dependency rule.** `engine/` imports nothing from `screens/`, `islands/`,
`ui/`, or React. Dependencies point one way:

```
ui / screens / islands  →  game/useGame  →  engine
                        ↘  content
```

This is enforced by convention today (see §11, Known gaps — there is no lint
rule for it yet). It matters for three reasons: the engine is unit-testable
without a DOM, it can be reasoned about as a spec, and it can be lifted
verbatim into a Node worker for server-side replay (§10).

---

## 4. The domain model: a skill DAG, not a level list

`engine/skills.ts` defines 8 skills of multiplicative reasoning over a
prerequisite graph. A list would only support "next level"; a graph supports
**prerequisite drop-back** — walking *down* to repair a broken foundation.

```mermaid
flowchart LR
  EG["equal-groups<br/><i>Harbor</i>"] --> AR["arrays<br/><i>Harbor</i>"]
  AR --> SC["skip-counting<br/><i>Reef</i>"]
  AR --> SQ["square-facts<br/><i>Reef</i>"]
  SC --> MI["mirror<br/><i>Mills</i>"]
  SQ --> MI
  MI --> SP["split<br/><i>Mills</i>"]
  SP --> DV["division<br/><i>Cove</i>"]
  AR --> AM["area-model<br/><i>fogged</i>"]
  SP --> AM
```

Two structures sit on top of the same graph:

- `SkillDef` — `{ id, name, prereqs, tiers, island }`. `tiers` is *intra-skill*
  difficulty (2–3 per skill); tiers are where the adaptive ramp lives.
- `IslandDef` — `{ id, name, skills[], customer, tagline }`. Islands are a
  **view onto the graph**, not a separate progression. An island is a bundle of
  1–2 skills plus a fiction wrapper.

The pedagogy for each node (and why it's on the ladder at all) is documented in
the source header of `skills.ts` and in PLANNING.md §Step 1 — that's the tutor's
argument, not the engineer's, so it lives next to the data.

**Standards traceability.** The ladder maps onto CCSS 3.OA.A.1 (equal groups),
3.OA.B.5 (commutativity/distributivity), 3.OA.A.6 (division as missing factor),
and 4.NBT.B.5 (area model), which is the credibility story for a tutoring
company. It is intentionally one domain deep rather than K-5 wide.

---

## 5. The mastery engine

`engine/mastery.ts` is the whole learning model in ~190 lines. It is a pure
reducer:

```ts
recordResult(prev: Progress, skill: SkillId, correct: boolean)
  → { progress: Progress, events: MasteryEvent[] }
```

`structuredClone` in, new object out, no mutation of the caller's state, no
side effects, no clock other than its own. Every transition it takes is
announced as a `MasteryEvent` — the UI never inspects state deltas to figure
out what happened, it renders the event log.

### 5.1 Per-skill state

```ts
interface SkillState {
  status: 'locked' | 'ready' | 'practicing' | 'mastered';
  tier: number;          // intra-skill difficulty, 0..tiers-1
  window: boolean[];     // last ≤5 results at THIS tier
  missStreak: number;
  recheckAt: number | null;  // clock value after which the spaced re-check counts
  reviewMisses: number;      // consecutive misses while mastered
}
```

`Progress` is `{ clock, skills }` where `clock` is total problems answered ever
— a logical clock, not wall time. **Deliberate:** spacing is measured in
*problems*, not minutes, so mastery can't be farmed by waiting and a kid who
puts the iPad down for a week loses nothing.

### 5.2 The state machine

```mermaid
stateDiagram-v2
  [*] --> locked
  locked --> ready: all prereqs satisfied
  ready --> practicing: first answer
  practicing --> practicing: tier up (4 of last 5)<br/>tier down (2 in a row missed)
  practicing --> mastered: top tier passed,<br/>then spaced re-check correct
  mastered --> practicing: 2 review misses (demote)
```

Rules, and the reasoning behind each:

| Rule | Value | Why |
|---|---|---|
| Tier up | 4 of last 5 correct at the current tier | Tolerates one slip. A 3-in-a-row rule punishes a mis-tap; a 5-of-5 rule punishes being a child. |
| Spaced re-check | after the top tier, one more correct answer ≥5 problems later | The difference between *chained it* and *kept it*. This is what makes "mastered" mean something. |
| Tier down | 2 consecutive misses | Fast enough to catch a kid who's guessing, slow enough not to punish a fumble. |
| Drop-back | at tier 0, target the weakest unmastered prerequisite | Repair the foundation instead of grinding the symptom. |
| Demotion | 2 consecutive misses while mastered | Mastery is a living state, not a checkbox. |
| Prereq satisfied | mastered, **or** practicing at tier ≥1 | Full mastery of `equal-groups` isn't required to *taste* `arrays`. Gating too hard is what makes these games feel like homework. |

### 5.3 Selection: `nextSkill(progress, islandSkills, pinned?, rng?)`

Priority order, highest first:

- **A pinned drop-back skill wins outright.** When `recordResult` emits a
  `drop-back`, the named prerequisite is served next *regardless of which island
  the player is standing on*, then the pin clears. Repairing a broken foundation
  outranks everything else, including review. See [ADR-0001](docs/adr/0001-drop-back-serves-the-prerequisite-in-place.md).
- **~25% of problems are spiral review** of any mastered skill, anywhere in the
  graph. This is the invisible assessment channel — review arrives as ordinary
  cargo, never as a quiz screen.
- Otherwise: the island's **weakest active skill** (lowest tier, then fewest
  wins in the window).
- A skill with an armed-but-not-yet-due re-check is **rested** — excluded from
  selection until `clock` passes `recheckAt`. That's what makes the spacing
  real rather than nominal.

Two consequences worth stating, because they are easy to get wrong:

- **The returned skill may not belong to `islandSkills`.** A caller that indexes
  by island rather than by the returned skill id will break. `useGame` reads the
  tier from `progress.skills[skill]` and is unaffected.
- **The pin is run state, not mastery state.** It never enters `Progress`, so the
  save schema is untouched and `Progress` stays a pure function of answered
  problems.

`rng` defaults to `Math.random` and exists so selection is testable at all — see
[ADR-0002](docs/adr/0002-engine-randomness-is-injected.md).

### 5.4 The loop, end to end

```mermaid
sequenceDiagram
  participant K as Kid
  participant IS as IslandScreen
  participant M as mechanic (Harbor/Reef)
  participant G as useGame
  participant E as engine
  K->>M: taps to STAGE the problem (loads 3 crates of 4)
  M->>IS: onStagingDone()
  IS->>K: phase = asking, chips appear
  K->>IS: picks a chip
  alt correct
    IS->>G: completeStop(firstTry)
  else first miss
    IS->>K: phase = teaching (running totals appear on the crates)
    K->>IS: retry → completeStop(false) on success
  else second miss
    IS->>K: phase = revealed (answer shown, no penalty)
    IS->>G: completeStop(false)
  end
  G->>E: recordResult(progress, skill, firstTry)
  E-->>G: { progress, events }
  G->>G: persist to localStorage
  G->>E: nextSkill + generateProblem for the next stop
  Note over G,IS: after 4 stops → arrived → Harbor Arrival overlay renders `events`
```

Two properties worth calling out:

- **The engine only ever sees first-try correctness.** Retries are a teaching
  affordance, not an assessment signal; crediting a second-attempt answer would
  make the model believe something false.
- **Wrong answers cost nothing.** No lives, no score decrement. The shipment
  comes up short, the customer waits, the running totals appear on the crates
  you already stacked. Feedback that teaches, per the PRD.

---

## 6. Problem generation

`engine/problems.ts` generates every problem procedurally — **no content
pipeline, no authored question bank**, which is what makes "one domain done
deeply" affordable in three days.

A `Problem` is deliberately *structured*, not a string:

```ts
{ skill, tier, a, b, answer, sequence?, choices[] }
```

`a` and `b` are the semantic factors (groups × per-group, rows × columns,
multiples × step) so a mechanic can **physically stage** the problem — 3 crates
of 4 rendered as 3 tappable crates holding 4 coconuts each — rather than print
"3 × 4 = ?". The staging is the pedagogy; a string couldn't carry it.

- **Difficulty** rides `tier` via widening factor ranges (`FACTOR_TIERS`) and
  per-skill shaping — e.g. `split` picks second factors (6/7/8, then 11/12)
  where the smart move is peeling off a ×5 or ×10.
- **Distractors are plausible mistakes**, not random numbers:
  off-by-one-group (`answer ± a`), off-by-one-item (`answer ± b`), neighbor
  facts (`(a+1)*b`). Three chips, one right. A kid who miscounts one group
  lands on a real chip, which makes the teaching phase land.
- **Repeat avoidance:** `generateProblem(skill, tier, avoid)` retries up to 10×
  to avoid serving the same `(a,b)` pair twice in a row.

---

## 7. The view layer

### 7.1 One fixed stage

`ui/Stage.tsx` renders a **1280×800 logical stage** scaled uniformly to fit the
viewport, letterboxed. Portrait phones get a rotate prompt.

This is a game-engine convention, not a web convention, and it's the right
trade here: every island mechanic positions physical objects (crates, dock
posts, sawn planks) in absolute coordinates. Responsive reflow of a *play field*
is a bug factory; one CSS transform on the root makes iPad, laptop, and
projector identical by construction. The cost — no true portrait layout — is
acceptable for an iPad-first game.

### 7.2 Screens

Three screens, switched by a discriminated union in `useGame`:

- **TitleScreen** — name picker or continue. No auth, no login.
- **ChartScreen** — the boat's chart. It is simultaneously the map, the level
  select, and the progress display; islands light gold when every skill in them
  is mastered. Fairshare Cove is hidden from the Chart entirely until
  `IslandDef.released` flips (ticket #25) — its implementation stays fully
  wired underneath, just unreachable via the UI. The mastery artifact and the
  navigation furniture are the same object, on purpose.
- **IslandScreen** — the shared island shell (order card, delivery-run dots,
  play area, parrot, answer chips) plus the Harbor Arrival overlay.

### 7.3 The mechanic contract — the main extension seam

An island mechanic is any component satisfying:

```ts
interface MechanicProps {
  problem: Problem;
  phase: 'staging' | 'asking' | 'teaching' | 'celebrating' | 'revealed';
  activeTool: ToolId | null;
  onStagingDone: () => void;
}
```

`activeTool` is required because a mechanic must be able to render **tool-transformed**
state ([ADR-0007](docs/adr/0007-tool-use-counts-as-first-try-correct.md)); the full tool
seam is pinned in [ADR-0008](docs/adr/0008-the-tool-seam-is-pinned-and-rack-state-is-derived.md).
Mechanics with no applicable tool yet take the prop and ignore it — one contract, not two.

The shell owns the phase machine, the chips, correctness, and the engine call.
The mechanic owns *only* the physical staging of one problem and tells the
shell when the staging is complete. That's the entire interface — a new island
is one component plus one line in the router.

**Mechanics route by `skill`, not by `island`.** This is subtle and it's the
reason spiral review works: a skip-counting review problem served on the Mills
island still stages as a Rhythm Reef hop sequence. Each *skill* has exactly one
physical representation, everywhere it appears.

The `phase` lifecycle:

```
staging → asking → ┬─ celebrating ──────────────→ next stop
                   ├─ teaching → asking → ...
                   └─ revealed (2nd miss) ───────→ next stop
```

### 7.4 Content as typed data

`src/content/` holds player-facing narrative as typed exports — Skip's lines,
Tallyman memos, crew members, the absurd cargo manifest, the Bottle's
serialized chapters. Strings never get inlined into JSX.

Two reasons: STORY.md is the canon and drift between doc and build is the usual
failure mode; and content selection needs to be **seeded, not random**
(`line(lines, seed)`, `pickCargo(seed)`) so the same problem shows the same
cargo across a re-render. That second reason is a live bug, not a hypothetical:
with random selection the cargo joke is re-rolled on every React re-render, so a
customer's order can change wording mid-problem while a child is reading it.

**The seam is `content/narrator.ts`** — a pure module that is the single source of
player-facing copy, seeded from the problem itself:

```ts
orderLine(problem, island)      parrotLine(phase, problem)
tallymanMemo(island)            bottleChapter(lifetimeDeliveries)
```

Screens import it and hold no literal player-facing strings. See
[ADR-0004](docs/adr/0004-narrator-module-owns-player-facing-copy.md).

Note the Bottle's unlock schedule is keyed to **lifetime deliveries**, never to
calendar days — a return hook with no streak pressure, per the PRD's stance
against time-based incentives.

---

## 8. Persistence

```ts
// key: "isle-multiply-save-v1"
interface Save { playerName: string; progress: Progress; visited: string[] }
```

- One save per browser. No accounts (explicit v1 non-goal).
- Written after **every answer**, not at session end — a kid closing the iPad
  mid-run loses at most the current stop.
- Reads are defensive: any parse failure or shape mismatch returns `null` and
  the game starts fresh rather than crashing on a corrupt save.
- Writes are wrapped — a full or blocked storage quota degrades to a
  playable-but-not-persisted session instead of an exception mid-delivery.
- The schema version lives in the storage **key**. A breaking change to
  `Progress` bumps to `-v2`, which orphans old saves rather than misreading
  them. Crude but correct for a no-backend v1; a real migration ladder is the
  v2 job.

---

## 9. Build, assets, and deploy

```mermaid
flowchart LR
  PNG["public/img/*.png + @2x<br/>committed, source of truth"]
  SVG["assets/svg/*.svg<br/>placeholder vectors"] -.->|"npm run assets (opt-in)"| PNG
  EXT["external art tools"] -.->|"drop in + git add"| PNG
  SRC["src/**"] -->|"tsc -b && vite build"| DIST["dist/"]
  PNG -->|"vite copies public/ verbatim"| DIST
  DIST -->|"serve -s dist"| RAIL["Railway"]
```

Solid edges are the automatic build path; dotted edges are manual authoring
steps that a human triggers.

**`public/img/` is committed, and is the source of truth for shipped art.**
Final artwork arrives from outside the repo — image generators, or an
illustrator — so the build must not manufacture it. Anything dropped into
`public/img/` is served as-is by dev, build, and deploy.

- **Asset generation is deliberately unhooked from `dev` and `build`.** An
  earlier revision wired the rasterizer as `predev`/`prebuild` so a deploy could
  never ship stale art. That inverted once real artwork entered the picture: a
  pipeline that regenerates on every dev start and every deploy would silently
  overwrite a dropped-in PNG with the placeholder vector it replaced. Losing
  authored art to a build step is a far worse failure than shipping a stale
  asset, so the hooks are gone.
- `npm run assets` survives as an **opt-in authoring helper**. It rasterizes
  `assets/svg/*.svg` to 1x + 2x PNGs via sharp, reading each export width from
  the file's `viewBox`, and skips any source whose outputs are already newer.
  It only ever writes filenames that have a matching SVG source.
- **Retirement convention.** Because the helper owns any name with a live SVG,
  replacing a placeholder means moving that SVG to `assets/svg/_retired/`. The
  vector stays in git history; the helper stops claiming the filename.
- **Consequence worth stating plainly:** Railway builds from the repo, so art
  ships only if it is committed. Uncommitted files look correct locally and are
  missing in production.
- `npm run build` = `tsc -b` then `vite build`. The type check is part of the
  build, so a type error fails the deploy rather than shipping.
- Production serves the built SPA with `serve -s dist` on Railway. Any static
  host or CDN works identically; nothing is server-rendered.
- Lint is `oxlint` (fast, zero-config); fonts are self-hosted via `@fontsource`
  so there's no Google Fonts round-trip on a school network.

---

## 10. Scaling to 1M interactions/minute

The question is: *how would this serve a million interactions per minute?*
1M/min = **~16,700 events/sec** sustained.

The key architectural fact: **the learning loop never needs the network.** The
mastery engine runs on the client, so scaling is a *telemetry and analytics*
problem, not a *request/response* problem. Nothing on the hot path fans out to
a server, which means the play experience is O(1) in user count.

### 10.1 Target architecture

```mermaid
flowchart LR
  C["Clients<br/>engine runs locally"] -->|"batched POST<br/>≤10 events / 60s"| ING["Ingest (stateless)<br/>autoscaled Node/TS behind ALB"]
  C -.->|"static assets"| CDN["CDN"]
  ING --> Q["Kafka / Kinesis<br/>partition key = learnerId"]
  Q --> W["Consumers<br/>replay engine, fold state"]
  W --> KV[("Learner state store<br/>DynamoDB / Redis<br/>PK = learnerId")]
  W --> WH["Warehouse<br/>S3 + Snowflake/BigQuery"]
  KV --> API["Read API<br/>resume · dashboards"]
  WH --> AN["Analytics<br/>item difficulty, ladder tuning"]
```

### 10.2 The reasoning, layer by layer

**Client.** Events are appended to a local buffer and flushed on whichever
comes first — **10 events accumulated, or 60 seconds elapsed** — plus an
immediate `visibilitychange` flush so backgrounding or closing the tab never
strands more than a few seconds of activity. At real K-5 pace (~5 problems/min
per actively-playing kid), the 60-second timer is what fires almost every
flush; the 10-event cap is a burst safety valve for unusually fast play, not
the normal trigger. That means a typical batch carries **~5 events, not 10** —
worth stating plainly because an earlier draft of this section assumed a 5-
second window would fill to the 10-event cap, which real pacing doesn't
support (a 5-second window at this pace fills well under one event on average).
At 1M interactions/min (16,700 events/sec, ~200K concurrent learners), that
works out to **~3,300 requests/sec** — a ~5× reduction in request count versus
raw event volume, not the order of magnitude a fuller batch would give, but
still the right lever: the 60-second window is chosen to match how a kid
actually plays, not to hit a target ratio. Each event is ~120 bytes
(`learnerId, skill, tier, correct, latencyMs, clock, ts`), so the whole firehose
is **~2 MB/s ≈ 7 GB/hour** regardless of batching window — batching trades
request *count* for request *size*, not total bytes. That bandwidth figure is
the one worth remembering: the workload is high-count, low-volume.

**Ingest.** Stateless, does nothing but validate and produce to the log.
Trivially horizontally scalable, no sticky sessions, no shared state. At
~3,300 req/s a handful of containers behind a load balancer covers it with
room to spare. It's Node/TypeScript so it shares the event type definitions
with the client — the wire contract is a compiled artifact, not a wiki page.

**The log.** Kafka/Kinesis, **partitioned by `learnerId`**. This is the one
non-obvious constraint: mastery is a *sequential state machine*, so events for
one learner must be processed in order. Partitioning by learner gives per-key
ordering for free while allowing unlimited parallelism across learners. Skill
mastery state shards perfectly by user — there is no cross-learner aggregate on
the write path, so there is no hot key and no distributed transaction anywhere
in the design.

**Consumers.** Each consumer runs **the same `recordResult` function this repo
already contains**, imported unchanged. Server-side replay of an append-only
event log rebuilds authoritative state, which (a) means the client-side model
can be trusted for UX and verified for records, and (b) means an engine bug is
fixed by fixing one function and replaying the log. Folding an event is pure
arithmetic — microseconds — so throughput per consumer is bounded by store I/O,
not CPU. ~16,700 events/sec across consumers doing batched writes is roughly
**8–16 workers**, and it autoscales on consumer lag.

**State store.** `PK = learnerId`, one item of ~2 KB holding all 8 skill states.
Every read and write is a single-key operation — the access pattern DynamoDB
(or Redis) is best at. Folding a learner's events per batch window collapses
~10 writes into 1, cutting the write rate by an order of magnitude again.

**Warehouse.** The raw event stream also lands in S3/Snowflake for the analysis
that actually improves the product: per-item difficulty (which `(a,b)` pairs
miss most), whether the 4-of-5 threshold is calibrated, whether the spaced
re-check gap of 5 predicts retention, where kids abandon a run.

### 10.3 What this buys, and what it costs

- **Play stays local.** Network failure degrades telemetry, never the lesson —
  the game is fully playable offline, which for a K-5 product on school wifi is
  a feature, not a footnote.
- **Every tier scales horizontally**, and the sharding key is chosen by the
  domain rather than reverse-engineered.
- **Cost is boring:** at ~7 GB/hour, this is a queue and a dozen containers, not
  a fleet. "1M interactions/min" sounds like an infrastructure problem and is
  actually a partitioning problem.
- **The honest cost:** a client-authoritative engine can be tampered with. For a
  practice game that's the right trade (no grades, no stakes); the moment
  outcomes are reported to a school, server-side replay becomes authoritative
  and the client is treated as a prediction. That switch is a config change in
  this design, not a rewrite — which is exactly why the engine has no React
  dependency.

---

## 11. Known gaps and deliberate omissions

Honest state of the build. Three categories, kept apart on purpose: **decided but
not built** (an ADR settles it, the code hasn't caught up), **undecided**, and
**deliberately omitted**.

Post-v1 backend features that would build on §10's shape — shared world state,
telemetry ingest, cross-device resume — are proposals only; see
[ROADMAP.md](ROADMAP.md).

### Decided, not yet built

These have ADRs; the work is scheduled, not open. A reader should not "fix" them
differently.

| Gap | Decision |
|---|---|
| Drop-back is advisory — the event fires, `nextSkill` ignores it | Serve the prerequisite in place, pinned globally — [ADR-0001](docs/adr/0001-drop-back-serves-the-prerequisite-in-place.md) |
| `nextSkill`/`generateProblem` call `Math.random()` directly, so neither is testable | Inject `rng`, defaulted — [ADR-0002](docs/adr/0002-engine-randomness-is-injected.md) |
| No test suite at all | Vitest over `engine/`, one test per §5.2 transition; build is the UI gate — [ADR-0003](docs/adr/0003-vitest-engine-tests-and-gate-tiers.md) |

**Not yet built and still undecided (PLANNING.md tracks them):**

- **Splitwood Mills and Fairshare Cove have no mechanic components.** The shell
  routes every non-skip-counting skill to `HarborOfGroups`, so `mirror`,
  `split`, and `division` currently stage as groups/arrays rather than as sawing
  and dealing. The seam (§7.3) is in place; the components are the work.
  Both are specified in [UX_SPEC §5](UX_SPEC.md).
- **No tool rack and no island-waking celebration.** Both are now specified
  ([UX_SPEC §4](UX_SPEC.md) and §6) and unbuilt. The rack is *usable*, not
  decorative — see [ADR-0007](docs/adr/0007-tool-use-counts-as-first-try-correct.md)
  for the assessment ruling, which leaves the engine unchanged.
- **Toll Gate showdowns** remain a STORY.md idea with no spec and no ticket.
- **`division` distractors are weak** (`makeChoices(q, 1, 2)` yields near-misses
  only) and `area-model` is a stretch goal with no island at all.

**Deliberate omissions (v1 non-goals, not oversights):** accounts and auth,
multiplayer, parent/teacher dashboards, native mobile, any backend, an open
world, sound.

**Engineering debt worth naming:**

- **The one-way dependency rule (§3) is convention, not a lint rule — deliberately.**
  See [ADR-0005](docs/adr/0005-dependency-rule-stays-a-convention.md): an
  import-boundary rule was considered and declined for v1, so do not add one
  "helpfully." The exposure is real and stated rather than hidden — nothing
  mechanically stops a contributor from importing a screen into the engine and
  invalidating the portability claim in §10. Revisit if many implementer lanes
  ever run over `engine/`.
- **Binary art is committed to git** (§9). That is the right call for a project
  whose artwork originates outside the repo, but it does mean PNGs land in
  history and diffs are opaque. At a team's scale this wants Git LFS or an asset
  CDN with content-hashed names; at this project's scale (a few dozen small
  files) it is not worth the setup cost.
- **No telemetry event emission exists — deliberately.** §10's client buffer is
  designed and left unbuilt; see
  [ADR-0006](docs/adr/0006-telemetry-is-designed-not-built.md). A buffer flushing
  to a no-op sink cannot be load-tested and demonstrates nothing the design
  doesn't. This makes §10 the whole artifact, so it has to stay rigorous.

---

## 12. How to extend it

**Add a skill:** add the id to `SkillId`, add a `SkillDef` with `prereqs` and
`tiers`, add a `case` to `generate()` in `problems.ts`, attach it to an island.
The mastery engine, chart, unlocking, and spiral review need no changes — they
read the graph.

**Add an island:** add an `IslandDef` and its position in `ChartScreen`'s
`POSITIONS`, write a component satisfying `MechanicProps`, and add one branch to
the mechanic router in `IslandScreen`. The shell (order card, dots, chips,
parrot, Harbor Arrival) is inherited.

**Add or replace art:** drop the PNG into `public/img/` using the filename the
code already references (`assets/INVENTORY.md` is the canonical list of names
and sizes; `assets/ASSET_PROMPTS.md` holds the generation prompt pack), then
`git add` it — Railway builds from the repo, so uncommitted art is missing in
production. If the name still has a placeholder in `assets/svg/`, move that SVG
to `assets/svg/_retired/` so `npm run assets` can't overwrite the new file. No
code change is needed; nothing rebuilds art automatically (§9).

**Tune the pedagogy:** the four constants that define "mastery" are
`WINDOW`, `NEEDED`, `RECHECK_GAP` in `mastery.ts`, and the demotion threshold.
They are deliberately all in one file, at the top, because they are the product
decisions most likely to be argued about. Change one and a test in §5.2's suite
should fail — that is the point of [ADR-0003](docs/adr/0003-vitest-engine-tests-and-gate-tiers.md).

---

## 13. Decision record

Architectural decisions live in [`docs/adr/`](docs/adr/). They are the answer to
"why is it like this?", and — during an orchestrated build — the thing a ticket
is checked against.

| ADR | Decision |
|---|---|
| [0001](docs/adr/0001-drop-back-serves-the-prerequisite-in-place.md) | Drop-back serves the prerequisite in place, not by sailing back |
| [0002](docs/adr/0002-engine-randomness-is-injected.md) | Engine randomness is injected, not called directly |
| [0003](docs/adr/0003-vitest-engine-tests-and-gate-tiers.md) | Vitest for engine tests; the production build is the UI gate |
| [0004](docs/adr/0004-narrator-module-owns-player-facing-copy.md) | A narrator module owns player-facing copy |
| [0005](docs/adr/0005-dependency-rule-stays-a-convention.md) | The engine's one-way dependency rule stays a convention |
| [0006](docs/adr/0006-telemetry-is-designed-not-built.md) | Telemetry is designed, not built |
| [0007](docs/adr/0007-tool-use-counts-as-first-try-correct.md) | Tool use counts as first-try correct, and a tool never gives the answer |
| [0008](docs/adr/0008-the-tool-seam-is-pinned-and-rack-state-is-derived.md) | The tool seam is pinned; rack state is derived from one new `everMastered` flag |

UI and product decisions live in [UX_SPEC.md](UX_SPEC.md) — art direction, the
glow budget, all four island mechanics, the usable tool rack, the island-waking
beat, and narrative cadence are settled there, along with a scope ledger (§10)
naming the order to cut in if the deadline bites.

**No architectural question is open.** Phase 1–2 of the orchestrated build is
complete: a ticket-writer with no access to the author can answer every "which
way?" from these ADRs plus the UX spec.
