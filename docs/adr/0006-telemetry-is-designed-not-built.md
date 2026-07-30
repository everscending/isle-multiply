# Telemetry is designed, not built

**Status:** accepted (2026-07-28)

ARCHITECTURE §10 answers "how would this serve 1M interactions/minute?" by treating the
problem as telemetry rather than request/response: the mastery engine runs on the client, so
play is O(1) in user count, and scaling is a matter of batching events into a partitioned
log and folding them with the same `recordResult` this repo already contains. Nothing in the
app emits an event today.

**Decision:** do not build the client event buffer for v1. Defend the design from §10.

## Considered options

- **Build `engine/telemetry.ts` against a no-op sink** (rejected): real event shape, real
  batching, discard at the end. It would buy one concrete demo beat — "here is the event,
  here is the batch of ten, here is where it goes." Rejected because the question being
  answered is a *design* question, §10 already answers it in more depth than a stub would
  demonstrate, and **a stub cannot be load-tested**, so it proves nothing a diagram doesn't.
  An hour spent here is an hour not spent on something a child can see.

## Consequences

- §10 must stay rigorous, because it is now the *entire* artifact: the event shape, the
  ~120-byte figure, the batching arithmetic (≤10 events or 60s, whichever first →
  16,700 events/sec → ~3,300 req/s → ~2 MB/s), and the reason `learnerId` is the partition
  key (mastery is a sequential state machine, so per-learner ordering is required and
  cross-learner parallelism is free).
- The strongest evidence for the claim is not a stub but a property the repo already has:
  `engine/` has no React dependency, so a consumer can import `recordResult` unchanged. That
  is worth demonstrating in the interview by opening the file.
- If a load-test number is ever wanted, the honest way to get one is k6 against a real ingest
  stub — a separate exercise, not a client buffer.
- Post-v1 backend features that would consume this design (shared world state, telemetry
  ingest, cross-device resume) are tracked as proposals in [ROADMAP.md](../../ROADMAP.md).
