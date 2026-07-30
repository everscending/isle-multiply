# Isle Multiply

A K-5 math game for Nerdy (Gauntlet Week 4): grades 4-5 multiplicative reasoning
as an island trade-route adventure. React + TypeScript + Vite; no backend (v1).

## What we've built

**Target user:** Kids roughly grades 4-5 (ages ~9-11), playing solo, iPad-first,
no adult help assumed, no login (name picker only). No accounts/multiplayer/
parent dashboard in v1.

**Basic building blocks**
- **Two screens total:** the **World Map / Chart** (a boat's chart — doubles as
  the progress display, not a separate menu) and the **Island play screen**
  (one screen per skill, each with its own minigame).
- **Delivery run** is the session unit: one leg of the route, 3-4 stops, ends
  at the next harbor. Each run opens with 2-3 spiral-review problems
  ("checking cargo from earlier islands") before new material.
- **Mastery engine** (~100 lines of TS, the actual product core): per-skill
  state over a prerequisite graph. A skill is **mastered** at 4-of-last-5
  correct at its tier, confirmed later by one spaced re-check. Struggling on a
  skill quietly **drops the kid back** to the prerequisite tier — no shame
  framing. Mastered skills stay in rotation (**spiral review**) and can be
  **demoted** if missed twice.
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

**How progression works:** Mastering an island's skill **wakes it** (lights,
music, harbor traffic return) and hands over that island's tool, permanently
usable afterward. A letter then arrives from the next island, whose fog thins
to a silhouette — pulling the kid onward. The Chart shows all *released*
islands' state at a glance: lit/awake = mastered, fogged = not yet reached.
Fairshare Cove is currently held back behind a release flag and doesn't
appear on the Chart at all. First run is a cold open (no title/tutorial);
returning kids see their lit islands and boat parked at the next stop.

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

_Full README (product stance, mastery model, scaling story) lands with the build._
