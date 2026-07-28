# ROADMAP — post-v1 backend & scaling features

**Status:** proposals only. Nothing here is decided, scheduled, or being built.
Deferred by decision on 2026-07-28 to circle back after the v1 release.

None of this changes v1. It exists because the PRD requires answering *"how would
this scale to 1M interactions/minute?"*, and the v1 architecture — a fully
self-contained client app — answers only the easy half of that question.

---

## 1. The problem this roadmap addresses

[ADR-0006](docs/adr/0006-telemetry-is-designed-not-built.md) decided that
telemetry is **designed, not built**: `ARCHITECTURE.md` §10 answers the scaling
question on paper, and nothing in the app emits an event. That decision still
stands for v1.

The gap it leaves is worth naming precisely. Append-only telemetry at ~17K
events/sec is a *solved shape* — partition by `learnerId`, batch, fold
asynchronously. No read-after-write, no contention, no consistency problem.
The design is correct, but it is not the hard version of the question, and
nothing in the product currently **contends** for anything.

So the filter for everything below is not *"what needs a server?"* but:

> **What creates a scaling problem with an interesting failure mode, while
> staying on-thesis — rewards follow demonstrated mastery, never grind?**

---

## 2. Candidate features

Ordered by cost to add after v1, cheapest first.

### 2.1 Shared world state — **purely additive**

A global goal all players advance together: light the lighthouse, wake an island
for everyone. Contribution requires *demonstrated mastery*, so it stays on-thesis
— the world visibly responds to learning, not to time spent. Fits the existing
island-waking beat in `UX_SPEC.md` §4.

- **Scaling problem:** single-key write contention — the classic. Sharded
  counters, approximate reads, CRDT counters, and why you never
  `UPDATE … SET n = n + 1` at 17K writes/sec.
- **Cost:** low. One endpoint, one counter, one number rendered on the map.
- **Prerequisites from v1: none.** Fire-and-forget `POST` on a `mastered`
  event. No identity, no history, no change to `Progress`.

**This is the recommended first backend feature** — it is the only item on this
list that requires nothing whatsoever from v1, and it makes §10's design real
enough to load-test (ADR-0006's own escape hatch: "the honest way to get a
load-test number is k6 against a real ingest stub").

### 2.2 Telemetry ingest — additive, needs one new event type

Make `ARCHITECTURE.md` §10 real: batch attempt events client-side, `POST` them,
fold them server-side with the same `recordResult`.

- **Scaling problem:** the one already documented in §10 — partitioned log,
  `learnerId` as partition key, per-learner ordering required because mastery is
  a sequential state machine, cross-learner parallelism free.
- **Cost:** low–moderate.
- **Prerequisite:** an attempt-level event, which does not exist yet. See
  [§3.1](#31-the-scaling-storys-event-is-not-the-engines-event).

### 2.3 Cross-device resume — moderate; the *identity* is the pivot, not the sync

A kid plays on an iPad at home and a Chromebook at school. Today progress is
trapped in one browser's `localStorage`, so switching devices loses their islands.

- **Scaling problem:** ordering and conflict. `Progress` is a sequential state
  machine, so two devices genuinely diverge. Event-sourced sync — append events,
  fold server-side — makes `learnerId`-as-partition-key load-bearing rather than
  decorative.
- **Cost:** the sync itself is easy. `Progress` is a plain serializable object
  with a monotonic `clock` (`src/engine/mastery.ts:29-30`) that works as a
  per-learner sequence number; last-write-wins on `clock` gets most of the way
  in an afternoon.
- **What actually makes it a pivot:** name-picker → real accounts is a *product*
  change in a K-5 app — parent email, COPPA, and a login surface the PRD
  explicitly lists as a non-goal. Technically ~1 day; product-wise a real
  decision.

**Payoff worth noting:** this unlocks the strongest demo line available — *the
same pure `recordResult` runs on the client and in the worker*. Today that is a
claim defended by opening a file. With a persisted event log it becomes a
replayable demonstration.

### 2.4 Tutor handoff — additive on top of 2.3

A mastery report a human tutor reads before a session: *"solid on 2s/5s/10s,
stalled on 7s, drops back on distributive split."*

**Highest strategic value on this list.** Nerdy sells human tutoring; the
per-skill mastery model is precisely the intake artifact a tutor wants. It turns
a game into session-prep for the core business.

- **Scaling problem:** read fan-out and freshness — materialized per-learner
  rollups, plus the "tutor opens the report 30 seconds after the kid stopped
  playing" staleness window. A different shape from ingest.
- **Cost:** moderate–high (a second UI), but the game client needs no changes
  beyond the sync in 2.3.
- **Blocked on:** accounts.

### 2.5 Cohort / classroom mode — new domain concept, mastery model untouched

A teacher sees the class live. **This is where 1M interactions/min actually comes
from:** 30 kids × thousands of classrooms.

- **Scaling problem:** the most interesting one here — hot partitions and
  *correlated* load. School bells mean traffic is spiky and synchronized, not
  Poisson: every third-grade class in a timezone hits at 10:05 Monday.
  Fan-out-on-write vs. fan-out-on-read.
- **Cost:** high. "Group" is a domain entity that exists nowhere today.
- **Not a rewrite:** per-learner stays per-learner; cohort is an aggregation
  layer on top. Additive at the engine layer, new surface everywhere else.
- **Blocked on:** accounts + groups.

### 2.6 Live tutor co-presence — **the real pivot**

A tutor watches the kid play in real time. The most Nerdy-native idea on the
list.

- **Scaling problem:** a *completely different axis* — 1M concurrent
  connections, not 1M events. Sticky sessions, presence fan-out, backpressure,
  and connection state that cannot be load-balanced statelessly.
- **Cost:** high. Stateful connection layer, a server holding session state, and
  a client that emits continuously rather than in batches.
- **Verdict:** not a rewrite of the game, but a genuinely separate system
  alongside it. The only item here that is a pivot rather than an addition.

---

## 3. What v1 leaves on the floor

The reason §2 is mostly additive is one architectural property, already true:
**`recordResult` is a pure reducer with no React dependency, and it already
returns an event list** (`src/engine/mastery.ts:80-84`) that nothing persists.
A Node worker can import that file unchanged today. ADR-0002's injected rng
means it is deterministic too.

The expensive version of this problem — "our game logic is tangled into
components, so the server can't reproduce it" — does not apply. Most of §2 is a
consumer bolted onto a seam that already exists.

Three specific gaps stand between that seam and any of the above.

### 3.1 The scaling story's event is not the engine's event

`MasteryEvent` (`src/engine/mastery.ts:34-41`) is **milestones only** —
`tier-up`, `recheck-armed`, `mastered`, `tier-down`, `drop-back`, `demoted`,
`unlocked`. There is no attempt-level event anywhere in the codebase.

§10's "~120 bytes, 16,700 events/sec" figure describes *"kid answered 7×8 with
56, correct, at tier 2"* — which nothing records. Milestones fire roughly once
per 5–10 attempts, so the two are an order of magnitude apart.

> **Interview note:** do not conflate these when presenting §10. The event being
> ingested at 1M/min is the attempt, not the milestone.

### 3.2 There is no stable learner id

`Save` is `{ playerName, progress, visited }` (`src/engine/storage.ts:7-12`).
`playerName` is a display string:

- two kids named Sam are the same learner;
- one kid who retypes their name becomes two learners.

Account-linking later has nothing to link *to*. A UUID minted in `newSave`
(`src/engine/storage.ts:34-36`) is about five lines.

### 3.3 Events carry no timestamp or id

`MasteryEvent` has no ordering key beyond array position and no idempotency key,
so a retried batch double-counts. This is the classic property that cannot be
retrofitted onto data already emitted.

---

## 4. The two cheap changes — deferred, with eyes open

§3.2 and §3.3 are each about five lines and get *harder* later rather than
merely remaining undone. Everything else on this page can be added cold.

**They were considered for v1 and deliberately deferred on 2026-07-28.** The
reasoning is recorded here so the tradeoff is not rediscovered from scratch:

The usual argument is *"capture events now, because code you can add later but
history you cannot."* For a shipping product that is decisive. **For a take-home
it is not** — no demo's play data is worth preserving, and pretending otherwise
would be motivated reasoning.

The real argument for spending the hour is different: it makes the seam
**demonstrable rather than asserted**. That is a presentation benefit, not a
data-preservation one, and it does not outrank finishing the game.

If this project ever becomes a product rather than a demo, do §3.2 and §3.3
first, before any user generates data worth keeping.

---

## 5. Explicitly rejected

Recorded because rejecting them is itself an engineering signal, and because
"why not just…?" will otherwise be re-asked.

- **Server-authoritative problem generation.** Puts network latency inside the
  tight answer loop, kills offline play, and buys nothing pedagogically.
  Knowing what *not* to centralise is a stronger signal than centralising
  everything. `generateProblem` stays on the client
  ([ADR-0002](docs/adr/0002-engine-randomness-is-injected.md)).
- **Leaderboards / competitive social.** Directly contradicts the product stance
  — rewards follow mastery, not grind or ranking. Additionally, any
  user-generated content in a K-5 product drags in COPPA and moderation, which
  is a real cost rather than a footnote.

---

## 6. Standing weakness worth owning

The v1 mastery model is **client-authoritative**. That is fine for a game and
wrong the moment mastery gates anything real — a tutor report, a certificate, a
parent-visible claim.

The correct posture, whenever a backend appears: **the server re-folds the event
log; the client's `Progress` is a cache, not a source of truth.**

This costs nothing to say and requires no code. Stating it unprompted is a
better answer than being caught by it.
