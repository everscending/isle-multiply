# Tool use counts as first-try correct, and a tool never gives the answer

**Status:** accepted (2026-07-28)

Mastering a strategy earns a tool that stays on the boat and works from then on
(UX_SPEC §6). That immediately raises an assessment question, because the engine records
**first-try correctness only** (ARCHITECTURE §5.4): does an answer reached with the Splitter
count as a first-try success?

**Decision:** yes, unconditionally. And the constraint that makes it sound: **a tool never
produces the final answer** — it transforms the problem into an easier form, and the child
still answers.

## Why

The product's thesis is that rewards follow demonstrated mastery. The obvious reading —
"unaided answers are the real ones, tool-assisted answers are lesser" — inverts the
pedagogy. `split` *is* the strategy of decomposing 7×8 into 7×5 + 7×3. A child who reaches
for the Splitter is doing the thing an entire island taught them to do. Marking that as a
lesser answer would teach them that the lesson was a trick.

The honest worry is the opposite one: if a tool trivialises the problem, the mastery model
ends up measuring tool-tapping rather than arithmetic. Rule 2 answers it. The Splitter on
7×8 displays two piles labelled 35 and 21; it does not display 56. The child still adds and
still picks a chip. The model still measures arithmetic — just arithmetic performed with the
strategy rather than without it, which is the whole point.

## Consequences

- **The engine is unchanged.** `recordResult` still receives one boolean. Tool use is not a
  parameter, not a modifier, and not recorded — there is no "assisted" state to reason
  about, and no second code path through the mastery model. This is what makes the decision
  cheap despite being conceptually large.
- **Tools are never withdrawn at higher tiers.** Removing the scaffold to test whether it was
  load-bearing is the gotcha assessment this product rejects; the spaced re-check already
  provides the "did they keep it" signal without ambush.
- **Every mechanic must render tool-transformed state.** A mechanic that can't show its
  problem in transformed form can't host the relevant tool — which is a constraint on
  mechanic design, not on the tool.
- Any future telemetry (currently not built, [ADR-0006](0006-telemetry-is-designed-not-built.md))
  would be the right place to record tool use, since "which strategies does this child reach
  for?" is a genuinely interesting analytics question. It is an analytics signal, never an
  assessment one.
