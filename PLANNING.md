# PLANNING.md — Game Design Process Tracker

The natural order of decisions for the math game. Each step depends on the ones before it. Mark progress by checking boxes and filling in the **Decision** line — a step isn't done until its decision is written down.

**Legend:** `[ ]` not started · `[~]` in progress · `[x]` done (decision recorded)

**THE GAME (decided 7/27, Monday night): "Isle Multiply" — a trade-route restoration adventure teaching multiplicative reasoning, grades 4-5.** (Working concept name during design was "Ten Islands.") Design history (K-2 addition → treasure map → Bridge Builder → the pivot) is archived in `.lavish/planning-history.html`; this file and `.lavish/planning-tracker.html` record only current decisions.

**Tech stack (locked 7/27): TypeScript/Node.js end-to-end.** V1 is a React + TypeScript + Vite SPA (Node.js toolchain), no backend, localStorage progress. Any future backend (the event-ingest path in the scaling story) is Node.js/TypeScript — which also aligns with Nerdy's own recently-rewritten TS/JS codebase.

---

## [x] Step 1: Learning design *(the starting point)*

Pedagogy is the content. Everything else serves this.

- [x] Pick the arithmetic domain and grade band
- [x] Define the skill graph — the prerequisite chain within the domain
- [x] Define "mastered" operationally

> **Decision:**
> *Domain/band:* **Multiplicative reasoning, grades 4-5**, with prerequisite drop-back reaching into grade-3 skills. Pivoted from addition-fluency K-2 because 4th-5th graders read fluently, which unlocks story-driven progression (quest letters, dialogue, humor) that pre-readers can't receive. The market reality makes drop-back a feature: many 4th-5th graders never actually mastered their facts, and this engine walks each kid down exactly as far as they need without shame.
> *Mastery rule:* unchanged from the original design — a skill is **mastered** at 4 of the last 5 correct at its current difficulty tier, **confirmed** by one correct spaced re-check in a later session. During spiral review, 2 misses on a mastered skill demotes it one tier and re-triggers the ladder.

**The skill ladder (8 nodes, a DAG).** Written for a reader who knows math but not elementary pedagogy — *what each skill is* and *why it's taught*:

| # | Skill | What it actually is | Why it's on the ladder |
|---|---|---|---|
| 1 | **Equal groups** | "3 × 4" understood as *3 bags of 4 things*. Multiplication defined as repeated grouping, not a symbol. | The foundation. Kids who skip this see × as arbitrary and try to memorize 100 facts blind. Every later strategy assumes "groups of." |
| 2 | **Arrays** | The same groups arranged in a grid: 3 rows of 4. | Makes structure visible. Rotate the grid 90° and 3×4 *becomes* 4×3 before anyone states a rule. Also the seed of the area model (node 8). |
| 3 | **Skip counting** (×2, ×5, ×10) | Counting in jumps: 5, 10, 15, 20… | These three tables have audible, visible patterns (5s end in 5/0; 2s are the evens). They become the kid's **anchor facts** — landmarks from which harder facts are derived rather than memorized. |
| 4 | **Square facts** (n×n) | 4×4, 6×6, 7×7… | Squares are unusually memorable (symmetry), adding more anchors to derive from. |
| 5 | **The Mirror** (commutativity) | a×b = b×a, always. | Cuts the fact table nearly in half. 7×2 looks scary; 2×7 is skip counting you already own. |
| 6 | **The Split** (distributive property) | 7×8 = (7×5) + (7×3): break a hard fact into two anchor facts. | **The keystone.** This is the "make-10" of multiplication — the general-purpose strategy that makes every unmemorized fact derivable. It is also literally how multi-digit multiplication works (23×4 = 20×4 + 3×4), so the algorithm later is obvious instead of ritual. |
| 7 | **Division as missing factor** | 24 ÷ 6 asked as "6 × ? = 24". | Taught this way, division requires zero new facts — it's multiplication read backwards. (The alternative, division-as-sharing, is where node 7's island *mechanic* comes from; the missing-factor framing is what transfers.) |
| 8 | **Area model** (stretch) | 23×4 drawn as a rectangle cut into 20×4 and 3×4. | The grades 4-5 core standard, and the payoff of nodes 2+6 combined. Stretch goal — the fogged final island. |

*Graph shape: 1→2→{3,4}; {3,4}→5→6; 6→7; {2,6}→8. Drop-back has real branches to walk down.*

## [x] Step 2: Core loop and mechanics

What the kid literally does every 30 seconds.

- [x] Choose the interaction verb(s)
- [x] Define the session shape
- [x] Wire the loop to mastery

> **Decision — mechanic-per-island (the variety answer):** each island's minigame *is* its skill, so mastering new skills visibly changes the game. Session 10 ≠ session 1 by construction.

| Island (v1) | Skill taught | The verb — what the kid does | Tool earned (usable everywhere after) |
|---|---|---|---|
| **Harbor of Groups** | Equal groups + arrays | Drag loose cargo into crates of equal size; arrange crates into rows on the dock. Order "3 crates of 4" is *seen*, then priced as 3×4. | **Crate-Grid** — snaps loose quantities into an array view |
| **Rhythm Reef** | Skip counting ×2/×5/×10 | Hop the dock posts to a drumbeat, landing in 2s/5s/10s. The beat *is* the times table. | **Skip-Drum** — counts any row in jumps instead of ones |
| **Splitwood Mills** | The Split (+ Mirror, Squares en route) | A too-big order (7×8) gets physically sawed into two easy sub-orders (7×5 and 7×3), each solved with anchor facts, then joined. | **The Splitter** — breaks any hard fact into two anchors; **Mirror** earned mid-island |
| **Fairshare Cove** | Division as missing factor | Deal a shipment equally among waiting customers; find "6 × ? = 24" by filling the dealt rows. | **Back-Spyglass** — turns any ÷ question around into an × question |
| *(fogged 5th)* | Area model | *(stretch)* Build warehouse floors as rectangles split into tens and ones. | — |

> *Session shape:* carried over — **delivery run** spine (advance-to-checkpoint: one leg of the route, 3-4 stops, ends at the next harbor), with warm-up split (2-3 spiral-review problems as "checking cargo from earlier islands"), adaptive ramp (difficulty follows the mastery model), generous soft-timer (never ends mid-delivery).
> *Wrong answers:* the shipment visibly comes up short or spills — the gap between what was delivered and what was ordered *is* the feedback. Nothing is taken away; the customer waits patiently.

## [x] Step 3: Theme and fiction

- [x] Choose the world metaphor
- [x] Define the mastery artifact
- [~] Name the mascot/companion (a parrot first mate — name TBD with the game's name)

> **Decision:**
> *Fiction:* **The quiet trade route.** After the Great Storm, the archipelago's islands stopped trading and went quiet — workshops dark, harbors empty. The player is a new courier captain (with a parrot first mate) rebuilding the route island by island. Each island's trade is stuck on problems only its local skill solves; helping enough **wakes the island** — lights on, music, harbor traffic — and the islanders hand over their signature tool. Then a letter washes up from the next island asking for help, as its fog thins to a silhouette.
> *Mastery artifact:* **The tool rack on the boat** (strategies as usable abilities — never taken away; a demoted skill's tool shows a "worn" state and gets re-sharpened by routing problems its way) plus **the waking map** (mastered islands stay lit and animated — progress is a glowing trail, not a number).
> *Reading:* grades 4-5 read fluently, so the story arrives as short letters and speech bubbles. Rule: no walls of text; every message under ~25 words; all text optional to the mechanics.
>
> **Revised 7/28 — the narrative layer.** The original fiction had no antagonist, no mystery, and no humor, which read as flat. Adopted in full: **the Tallyman** (a bureaucrat who decreed that every shipment be counted one item at a time — the villain *is* the misconception, so every group/skip/split is an act of resistance), **Skip's affliction** (the parrot physically cannot count by ones), **an absurd cargo manifest**, **Toll Gate showdowns** (mastery payoff: race the inspector, losing impossible), **the Crew** (island customers join the boat; the tool rack gets faces), and **the Bottle** (serialized reveal — he can't multiply; the ending is that you teach him).
>
> **Canon lives in [STORY.md](STORY.md); player-facing strings live in [`src/content/`](src/content/) as typed data.** This block records only that the decision was made.

## [x] Step 4: Structure and scope

- [x] Choose structure
- [x] Define first-run experience
- [x] Define what a returning kid sees

> **Decision:**
> *Structure:* **Two places — the World Map and the Island play screen.** The map is diegetic (it's the boat's chart, and it *is* the progress display — the earlier "don't spend the metaphor on navigation furniture" rule is satisfied because here navigation and mastery artifact are the same object). Each island plays as a single screen with its own mechanic; overlays for tool-earned, island-waking, and session-end beats.
> *First run:* cold open mid-sail — the boat approaches Harbor of Groups, the parrot hands over a trivially small first order (2 crates of 3), no title screen, no login, no tutorial text. Name picker after the first delivery.
> *Returning kid:* the chart, their lit islands gently animating, the boat bobbing at the next stop, tools on the rack.

## [x] Step 5: UX skeleton

Greybox the three screens with zero art — boxes and placeholder text. If the flow doesn't work in grey, no aesthetic saves it.

- [x] Island play screen wireframe (one per v1 mechanic — 4 total, they share a shell)
- [x] World Map / chart screen wireframe
- [x] Session-end (harbor arrival) wireframe

> **Decision:** greyboxes in `.lavish/greyboxes.html` — 7 panels: shared shell (order card / delivery-run dots / play area / customer + parrot / tool rack), the four island play-area variants, the Chart (map = progress = level select; one primary action), and Harbor Arrival (growth meters not scores, letter tease, first-class "done for today"). Frame: one 16:10 landscape stage, scale-to-fit, portrait gets a rotate prompt. Signed off 7/27.

## [x] Step 6: Art direction and design system

- [x] Confirm or replace **Paperlight** ([CUSTOM_DESIGN_SYSTEM_OPTION1.md](CUSTOM_DESIGN_SYSTEM_OPTION1.md)) against the island world — its "one painterly glow reserved for mastery moments" maps onto island-waking, as predicted
- [x] Finalize tokens: palette, type, shape language, shadow/press rules ([CUSTOM_DESIGN_SYSTEM.md](CUSTOM_DESIGN_SYSTEM.md) process)
- [x] Ratify the glow budget
- [~] Build the component set: button, card, cargo/crate pieces, map, parrot — buttons/cards/chips built; tool rack and Chart pieces pending Steps 7 and D9/D10

> **Decision (7/28):** **"Paperlight, tropical" — ratified as built.** Storybook paper-cutout
> construction with the palette punched up to saturated tropical: flat fills, 3–4px ink outlines,
> hard offset shadows (never blurred), ±1.5° rotations, chunky press physics. Baloo 2 display +
> Nunito body, self-hosted. `src/styles/tokens.css` is the implementation.
> *Glow budget:* **exactly 3 uses** of gold-as-glow — island-waking on the Chart, the tool-earned
> overlay, and the Harbor Arrival card when a skill was actually mastered that run. Gold as a flat
> fill is unrestricted; the budget governs the glow.
>
> **The full spec, including banned tells and the verification checklist, is [UX_SPEC.md](UX_SPEC.md).**
> This block records only that the decision was made.

## [~] Step 7: Juice

- [ ] Squash-and-stretch on every interaction; one easing family
- [x] Mastery moment (island waking) — **specified** in [UX_SPEC.md §4](UX_SPEC.md): a 5-step beat on the Chart (island lights and stays animated, crew member joins the boat, tool lands on the rack, next island's fog thins), plays once per island, skippable. Not yet built.
- [ ] Sound pass (drag, correct, island-wake; Rhythm Reef needs its drumbeat) — v1 non-goal unless time allows
- [x] Session-end beat (harbor arrival) — built; growth report renders the run's mastery events

## [ ] Step 8: Kid-lens validation *(now a 9-11 lens)*

- [ ] Usable without adult help; text short and optional
- [ ] Touch targets ≥ 64px on iPad (kept — good touch design regardless of age)
- [ ] Wrong answers feel safe (short shipment, patient customer — no harsh fail states)
- [ ] Squint test vs. a shadcn template — would a stranger see a designer's opinion?

---

## Decision queue — CLEARED (7/28)

All twelve phase-1 decisions are closed. The record lives in
[`docs/adr/0001`–`0007`](docs/adr/) (architecture) and [UX_SPEC.md](UX_SPEC.md) (product/UI).
`ARCHITECTURE.md` §13 indexes them.

| # | Decision | Outcome |
|---|---|---|
| D1 | Prerequisite drop-back | Serve the easier skill in place, pinned globally — no sailing back |
| D2 | Engine randomness | Injected, defaulted — makes selection testable |
| D3 | Tests and gate tiers | Vitest over `engine/`; production build is the UI gate |
| D4 | Content wiring | `content/narrator.ts` owns all player-facing copy |
| D5 | Telemetry | Designed, not built — defend from ARCHITECTURE §10 |
| D6 | Dependency rule | Stays a convention; lint rule considered and declined |
| D7 | Art direction | "Paperlight, tropical" ratified as built |
| D8 | Glow budget | Exactly 3 uses of gold-as-glow |
| D9 | Island mechanics | Build both Splitwood Mills and Fairshare Cove |
| D10 | Tool rack | **Usable** — tools transform the problem, never give the answer |
| D11 | Island-waking | Full beat on the Chart |
| D12 | Narrative cadence | Four beats: Skip, Tallyman, Bottle, crew |

**Carried forward, not blocking:** parrot and fifth-island names (candidate: "Skip," since he
skip-counts) · voice-over is a nice-to-have, not required, since 4th–5th graders read ·
Toll Gate showdowns remain an unspecified STORY.md idea.

**Open scope risk, stated plainly:** the decided set totals ~17.25h against a Wednesday with
about 10 in it. [UX_SPEC §10](UX_SPEC.md) is the scope ledger and names the order to cut in.

## Suggested timeline against Wednesday

- **Monday night:** Steps 1-4 decided ✓ · Step 5 greyboxes sketched ✓ (signed off 7/28)
- **Tuesday (done):** repo scaffolded in `isle-multiply/` — Vite + React + TS, git initialized, asset pipeline (`assets/svg/` → `npm run assets` → 1x/2x PNGs in `public/img/`), `assets/INVENTORY.md` (~45 assets), `assets/ASSET_PROMPTS.md` prompt pack for external hero-art generation, 4 vibrant placeholder assets built ✓
- **Tuesday AM:** Steps 5-6 done fast → build all day (shared shell + Harbor of Groups first, then Rhythm Reef) ✓ — vertical slice playable and playtested: mastery engine + Chart + both islands + Harbor Arrival, vibrant Paperlight applied in code
- **Tuesday PM:** 2 islands playable end-to-end with map + mastery engine, deployed
- **Wednesday:** islands 3-4, Step 7 juice, Step 8 validation, README + demo video + portal submission
