# UX_SPEC.md — Isle Multiply

The source of truth for how the game looks and behaves. Where PRD.md says *what* and
ARCHITECTURE.md says *how it's built*, this says **what a ticket must produce and what the
verification gate checks against**.

Companion to [PRD.md](PRD.md) · [STORY.md](STORY.md) (narrative canon) ·
[ARCHITECTURE.md](ARCHITECTURE.md) · [PLANNING.md](PLANNING.md) (decision log) ·
[CUSTOM_DESIGN_SYSTEM.md](CUSTOM_DESIGN_SYSTEM.md) (the process this direction came from).

Greybox wireframes that this spec dresses: `.lavish/greyboxes.html` (7 panels, signed off
2026-07-27).

> **Status: complete.** Every UI/UX decision is settled. A ticket-writer with no access to
> the author can answer every "which way?" from this document and `docs/adr/`.
> §10 is a scope ledger — this spec describes more work than the deadline contains, on
> purpose, and names the order to cut in.

---

## 1. Art direction — "Paperlight, tropical" *(ratified)*

Adopted as built. `src/styles/tokens.css` is the implementation; this section is the rule
it answers to. Confirms [CUSTOM_DESIGN_SYSTEM_OPTION1.md](CUSTOM_DESIGN_SYSTEM_OPTION1.md)
against the island world, with the palette punched up from muted storybook to saturated
tropical per the 2026-07-28 directive.

### 1.1 Construction rules

The look is **paper cutouts stacked on paper**, not illustration and not UI chrome:

- **Flat fills only.** No gradients anywhere. A gradient is the single fastest way to make
  this read as generic.
- **3–4px ink outlines** (`--ink` `#3a2e2a`) on every foreground object.
- **Hard offset shadows** — `6px 6px 0` at ~28% ink. Never a blurred shadow. The shadow is
  a second sheet of paper behind the first, not a light source.
- **Slight rotations** (±1.5°) on cards and notes, so nothing sits perfectly square.
- **Chunky press physics.** Buttons carry a `0 6px 0` solid offset that collapses to `0`
  on `:active` with a 6px translate. The button is a physical object being pressed down.

### 1.2 Tokens

| Role | Token | Value |
|---|---|---|
| Sea | `--sea-1` / `--sea-2` | `#17b3d1` / `#0e8aa8` |
| Sky | `--sky` | `#aee9f7` |
| Paper / parchment | `--paper` / `--parchment` | `#fff6e3` / `#f7e6c4` |
| Ink | `--ink` / `--ink-soft` | `#3a2e2a` / `#6b5a52` |
| Accent — action | `--coral` | `#ff6b57` |
| Accent — correct | `--lime` | `#a4e022` |
| Accent — secondary | `--teal` | `#2ec4b6` |
| Wood | `--timber` | `#d98f43` |
| **Mastery gold** | `--gold` | `#ffd65c` — **budgeted, see §2** |

Type: **Baloo 2** display, **Nunito** body, both self-hosted via `@fontsource` (no Google
Fonts round-trip on school wifi).

### 1.3 Banned tells — non-negotiable

From the kickoff brief, these are what make UI read as AI-generated. None may appear:

Inter or system fonts as display type · Tailwind default palette, especially purple/indigo
gradients · `rounded-2xl` cards with soft shadows · emoji as icons · stock lucide icons ·
glassmorphism · centred-column layout on every screen · any blurred shadow · any gradient.

### 1.4 Accessibility floors

- Touch targets **≥ 64px** in both dimensions. Answer chips are 118×92.
- Body copy ≥ 15px; on-stage copy ≥ 18px.
- All text on `--paper` or `--parchment` uses `--ink`, never `--ink-soft`, at sizes under 16px.
- Colour is never the only signal — a correct chip changes colour *and* pops in scale.

---

## 2. The glow budget *(ratified — exactly 3)*

The Paperlight thesis is that **one** painterly effect exists and it is reserved for
mastery. That only holds if the budget is written down, so:

`--gold` may be used as a **glow** (`.mastery-glow`) in exactly three places:

1. **Island-waking on the Chart** — the celebration beat (§4).
2. **Tool-earned overlay** — when a strategy joins the rack.
3. **Orders Cleared card** — only when a skill was actually mastered during that run.

Nothing else in the app may glow. `--gold` as a *flat fill* (a lit island's colour on the
Chart, a star, a lamp) is unrestricted — the budget governs the glow, not the hue.

**Test for a reviewer:** if a screenshot shows gold bloom and no skill was mastered to earn
it, that is a bug.

---

## 3. Screens and frame

One **1280×800 logical stage**, scaled uniformly to fit and letterboxed (`ui/Stage.tsx`).
Portrait gets a rotate prompt. Rationale in ARCHITECTURE §7.1 — every mechanic positions
physical objects absolutely, and reflowing a play field is a bug factory.

| Screen | Role |
|---|---|
| **Title** | Name picker or continue. No auth, no login. |
| **Chart** | The boat's chart. Simultaneously map, level select, and progress display — navigation furniture and mastery artifact are deliberately the same object. |
| **Island** | Shared shell (order card, delivery-run dots, play area, parrot, answer chips) + Orders Cleared overlay. |

**First run:** cold open mid-sail — no title screen, no tutorial text. The boat approaches
Harbor of Groups and Skip hands over a trivially small first order (2 crates of 3). Name
picker appears *after* the first delivery.

**Returning:** the chart, lit islands gently animating, the boat bobbing at the next stop.

---

## 4. The island-waking celebration *(specified — the mastery payoff)*

The one moment where "rewards are earned only by demonstrated mastery" becomes something a
child can see. Triggered by the `mastered` event that `recordResult` already emits, when it
completes the last unmastered skill on an island.

**Placement:** on the **Chart**, not on the Orders Cleared card. The payoff must land on the
world, not on a text list.

**Beat sequence** (~4s total, skippable by tap):

1. The boat arrives at the Chart as normal; the island sits asleep.
2. **The island lights** — flat `--gold` fill replaces the asleep colour, glow use ①, and
   its idle animation starts (it keeps animating forever after; a lit island is never
   static again).
3. **The crew member joins** — the island's customer hops onto the boat and stays there.
   The tool rack gets a face, per STORY.md.
4. **The tool lands on the rack** — glow use ②, then settles.
5. A letter from the next island washes up, and that island's fog thins to a silhouette —
   unless the next island is unreleased (ticket #25), in which case it isn't on the Chart
   to thin at all; `IslandDef.released` gates whether an island appears there before this
   step can apply to it.

**Rules:**

- No score, no coin, no confetti-for-its-own-sake. Everything in the beat is a *state change
  in the world* that persists afterward.
- Nothing is ever taken away. A demoted skill dims its tool to the worn state; it never
  removes it.
- The beat plays **once per island**, on first waking. Re-mastering after a demotion
  re-lights the island without replaying the full sequence.

---

## 5. Island mechanics *(specified — four islands, four verbs)*

The mechanic contract is settled (ARCHITECTURE §7.3): a mechanic receives
`{ problem, phase, onStagingDone }`, owns only the physical staging of one problem, and
**routes by `skill`, not by `island`** — so a skip-counting review problem stages as a Reef
hop wherever it is served. Adding a mechanic is one component plus one router branch.

**v1 ships all four.** This delivers PLANNING Step 2's claim in full — each island's
minigame *is* its skill, so session 10 differs from session 1 by construction.

| Island | Skill | The verb |
|---|---|---|
| Harbor of Groups | `equal-groups`, `arrays`, `square-facts` | Load crates, arrange rows — **built** |
| Rhythm Reef | `skip-counting` | Hop the posts to a drumbeat — **built** |
| Splitwood Mills | `split`, `mirror` | Saw a too-big order into two easy ones — **to build** |
| Fairshare Cove | `division` | Deal a shipment out among customers — **to build** |

### 5.1 Splitwood Mills — the Split *(the keystone)*

`split` problems arrive with factors chosen so peeling off a ×5 or ×10 is the smart move
(`problems.ts`). The staging must show a quantity **broken apart and rejoined** — that is
the whole pedagogy, and crates cannot express it.

**Staging (7 × 8):** one long stack of 8 timber lengths, 7 deep. Anchor marks sit at the ×5
and ×10 positions.

1. The kid drags the saw to a mark and cuts. The stack becomes two piles: **7×5** and **7×3**.
2. Each pile is priced separately with its anchor fact — the numbers appear on the piles.
3. The piles slide back together; `onStagingDone` fires and the chips ask for the total.
4. **Teaching phase (first miss):** the two sub-totals appear on their piles — 35 and 21 —
   so the miss is repaired by seeing the parts, not by being told the answer.

**Rules:** any legal cut is accepted; there is no "wrong place to saw." A cut that lands off
an anchor still works, it's just harder to price — the kid discovers *why* anchors are good
rather than being told. `mirror` problems stage here too: the stack rotates 90° and is
visibly the same amount.

### 5.2 Fairshare Cove — division as missing factor

`division` is asked as "6 × ? = 24", never as long division. The mechanic must make the
*missing factor* the thing the kid finds.

**Staging (24 ÷ 6):** a heap of 24 crates on the dock; 6 customers waiting, each with an
empty tray.

1. The kid deals **one row at a time** — a full round gives every customer one crate.
2. Rows dealt so far are visible and countable; the heap shrinks.
3. When the heap empties, `onStagingDone` fires and the chips ask how many each customer got.
4. **Teaching phase:** the dealt rows are numbered — the answer is literally the number of
   rows, which is the missing-factor insight made physical.

**Rules:** dealing is always fair by construction — the kid cannot give one customer more
than another, because the unit of action is a *round*, not a crate. That constraint is the
lesson.

> **Cost note, recorded honestly:** building both was chosen over building Mills alone,
> at roughly 5.5h against ~3h. See §10.

---

## 6. The tool rack *(specified — tools are usable)*

Mastering a strategy earns a **tool** that lives on the boat and works from then on. This is
the mastery artifact from PLANNING Step 3, made real rather than decorative.

### 6.1 The rack

Runs along the bottom of the island shell. It no longer appears on the Chart — the chart
instance was deferred (ticket #25) because nothing there consumed a selected tool; the
functional rack lives on `IslandScreen` only.

- **Earned** tools are full-colour and tappable.
- **Unearned** tools show as an empty peg with a faint silhouette. This is deliberate — the
  PRD requires *always a visible next goal*, and a silhouette says "there is a thing here
  you don't have yet" without shaming.
- **Worn** (skill demoted) tools stay fully usable but visibly dulled, and re-sharpen as the
  skill recovers. **Nothing is ever removed from the rack.**

### 6.2 What each tool does

| Tool | Earned from | Tapping it |
|---|---|---|
| **Crate-Grid** | `equal-groups` / `arrays` | Snaps loose items into neat rows |
| **Skip-Drum** | `skip-counting` | Counts a row in jumps instead of ones |
| **Mirror** | `mirror` | Flips 7×2 into 2×7 |
| **The Splitter** | `split` | Saws a hard fact into two anchor facts |
| **Back-Spyglass** | `division` | Turns "24 ÷ 6" into "6 × ? = 24" |

### 6.3 The two rules that make this work

**1. A tool never produces the final answer.** It transforms the problem into an easier
*form*; the child still answers. The Splitter on 7×8 shows two piles labelled 35 and 21 — it
does not show 56. This is the constraint that keeps the mastery model honest: a child who
taps the Splitter on every problem is still doing the arithmetic, so the model is still
measuring arithmetic.

**2. Using a tool still counts as first-try correct.** Non-negotiable, and the reason is the
whole product: the strategy *is* the skill being taught. Penalising a child for using the
Splitter would punish them for doing exactly what an entire island taught them to do. See
[ADR-0007](docs/adr/0007-tool-use-counts-as-first-try-correct.md).

**Corollary — tools are never withdrawn to "test" the child.** They stay available at every
tier, including the top. Removing the scaffold to check whether it was load-bearing is
precisely the gotcha assessment this product rejects; the spaced re-check already answers
"did they keep it" without ambush.

### 6.4 Pinned contract

The full seam — `ToolId`, `ToolDef`, `toolStatus`, `toolApplies`, and the `activeTool`
addition to `MechanicProps` — is pinned verbatim in
[ADR-0008](docs/adr/0008-the-tool-seam-is-pinned-and-rack-state-is-derived.md) and is
**non-relitigable**. Two points that matter to this spec:

- **Rack state is derived from `Progress`, never stored.** `earned` = mastered;
  `worn` = `everMastered` and not currently mastered; `unearned` otherwise. The rack cannot
  drift from mastery because it holds no state of its own.
- **`SkillState` gains `everMastered`**, set once and never cleared — without it a demotion
  would take a tool *off* the rack, which §6.1 forbids.

### 6.5 Inapplicable tools

A tool tapped on a problem it can't help with is **inert**: a small shake, no effect, no
penalty, no scolding. Discovering which tool fits which problem is itself worth learning, and
punishing exploration would suppress it.

---

## 7. Narrative cadence *(specified — six beats)*

All copy comes from `content/narrator.ts` ([ADR-0004](docs/adr/0004-narrator-module-owns-player-facing-copy.md));
screens contain no literal player-facing strings. Canon is [STORY.md](STORY.md).

| Beat | When | Source |
|---|---|---|
| **Skip's line** | Every stop, keyed to the phase | `parrotLine(phase, problem)` |
| **Tallyman memo** | On island entry | `tallymanMemo(island)` |
| **Bottle chapter** | At Orders Cleared, keyed to **lifetime deliveries** | `bottleChapter(n)` |
| **Crew member joins** | On island-waking (§4, step 3) | `characters.ts` |
| **The premise, goal, and who's-who** | Captain's Orders panel (Chart) and Prologue (first launch) | `PREMISE_BEATS` / `GOAL` / `WHOS_WHO_ENTRIES` |
| **Chart no-progress line** | Chart header, before any delivery | `CHART_NO_PROGRESS_LINE` |

**Voice rules (binding):**

- **Under ~25 words per message.** No walls of text.
- **All text is optional to the mechanics.** A child who reads nothing can still play
  correctly — the staging carries the maths.
- **The Tallyman is the misconception**, not a bully. He decrees counting one item at a
  time; every group, skip and split is an act of resistance. He is never cruel to the
  player.
- **The Bottle is keyed to deliveries, never to days.** A return hook with no streak
  pressure — time-based incentives are the thing this product rejects.
- Wrong answers are never mocked. The shipment comes up short; the customer waits.

---

## 8. Feedback and failure

The phase machine (`staging → asking → teaching → revealed | celebrating`) is owned by the
island shell.

- **First miss → `teaching`.** Running totals appear on the crates already stacked. The
  child sees *why*, then retries.
- **Second miss → `revealed`.** The answer is shown. No penalty, no life lost, no sound of
  failure.
- **Only first-try correctness reaches the engine.** Retries are a teaching affordance, not
  an assessment signal (ARCHITECTURE §5.4).
- **Distractors are plausible mistakes** — off-by-one-group, off-by-one-item, neighbour
  facts — so a child who miscounts lands on a real chip and the teaching phase has something
  to correct.
- **Nothing is ever removed.** No score decrement, no lost progress, no harsh fail state.

---

## 9. Verification checklist

What the UI gate checks a ticket against:

- [ ] No banned tell from §1.3 appears anywhere in the diff.
- [ ] No gradient, no blurred shadow, no glassmorphism.
- [ ] Glow used only in the three budgeted places (§2), and only when earned.
- [ ] Every interactive target ≥ 64px.
- [ ] No literal player-facing string outside `content/` (§7).
- [ ] Every message under ~25 words; the screen is playable with all text ignored.
- [ ] No fail state removes anything the player has earned.
- [ ] Layout holds at 1280×800 logical and scales to iPad Safari without reflow.
- [ ] **No tool reveals a final answer** (§6.3 rule 1) — the single check that keeps the
      mastery model measuring arithmetic rather than tapping.
- [ ] **Tool-assisted answers reach `recordResult` as ordinary first-try correct** — no
      "assisted" flag, no second path through the engine (ADR-0007).
- [ ] Unearned tools show as silhouettes, not as locked/greyed teases; nothing is ever
      removed from the rack.

---

## 10. Scope ledger — read before cutting

The decisions above total **~17.25h** of build, against a Wednesday-evening deadline with
perhaps 10 hours in it — and that figure excludes the demo video, README pass and portal
submission. **This spec describes more than one day contains.** That is stated plainly here,
once, so the trade is made knowingly rather than discovered at 9pm Wednesday.

| Item | Cost | What cutting it costs you |
|---|---|---|
| §6 usable tools (D10) | ~4h | The most distinctive idea in the product. Falling back to display-only trophies (~1.5h) keeps the artifact and loses the verb. |
| §5 both mechanics (D9) | ~5.5h | Dropping Fairshare Cove saves ~2.5h and leaves three islands with three real verbs — still delivers the claim. Mills is the keystone; cut it last. |
| §4 island-waking (D11) | ~2h | The product stance made visible, and the shot the demo video is built around. Expensive in a way hours don't capture. |
| ADR-0003 tests | ~1.5h | The strongest engineering answer available on a repo whose engine is a pure reducer. |
| ADR-0004 narrator | ~1.5h | Leaves `src/content/` as dead code any reviewer spots in a minute. |
| §7 narrative beats (D12) | ~1h | Skip's lines already exist; the Tallyman and Bottle are what go. |

**The honest order to cut in, if it comes to that:**

1. **Fairshare Cove** — three islands with three genuine verbs still proves the claim.
2. **The Bottle and Tallyman beats** — Skip alone carries the voice.
3. **Usable tools → display-only** — keeps the mastery artifact, loses the interaction.
4. **Tests.**

**Do not cut the island-waking beat.** Every other thing in this document exists to make
that one moment mean something; without it the product is a competent worksheet.

A note on sequencing rather than cutting: **§6's usable tools depend on the mechanics in §5
being able to render transformed state** (ADR-0007). Build mechanics first. If time runs out
mid-§6, the rack degrades gracefully to display-only — which is why that fallback sits third
in the cut order rather than first.
