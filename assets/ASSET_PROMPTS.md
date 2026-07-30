# Isle Multiply — Prompt Pack for Hero Asset Generation

Paste these into Midjourney, DALL-E, Ideogram, or any image generator. Each prompt
is self-contained. Generate a few variants, pick the best, then hand the image
back to Claude Code to background-remove/crop/resize and drop into the pipeline
(`assets/` → `public/img/`, same filename as the placeholder it replaces).

## The style block (prepend to EVERY prompt)

> Vibrant flat paper-cutout illustration for a children's game, layered
> construction-paper collage style, bold dark brown outlines, hard offset paper
> shadows, saturated tropical palette of bright turquoise, hot coral, sunny
> golden yellow, and lush lime green, clean shapes, cheerful and eye-catching,
> no gradients, no photorealism, no text, plain solid background

Keeping this block identical across every generation is what makes assets from
different sessions look like one artist made them.

The one sanctioned exception is a backdrop whose job is to be *empty* — the
block's "layered collage" plus four saturated colours will fill open space with
coloured bands. `chart-map-bg` and `title-screen-bg` therefore inline a
narrowed copy of the block; see §7 for the full reasoning.

**Consistency tips:** generate all parrot poses in ONE session/thread (or use the
first accepted parrot as an image reference for the rest); ask for "plain solid
light background" so background removal is trivial; regenerate rather than
accept an off-palette result — palette drift is the thing you can't fix later.

---

## 1. Skip the parrot — mascot sheet (highest value)

**parrot-idle** (replaces existing placeholder)
> [style block] + A plump cheeky parrot mascot with a bright turquoise body,
> lime green belly, coral red folded wing, golden yellow beak, and a tiny
> three-feather crest in coral and gold, floating in the air, upright and smiling, facing
> slightly right, full body, centered

**parrot-cheer**
> [style block] + The same plump turquoise parrot mascot with lime belly and
> coral wing, wings spread wide in celebration, beak open in a joyful cheer,
> small paper confetti pieces around it, full body, centered

**parrot-think**
> [style block] + The same plump turquoise parrot mascot, head tilted with one
> eye squinted thoughtfully, one wingtip touching its chin like a scholar,
> full body, centered

**parrot-sleep**
> [style block] + The same plump turquoise parrot mascot perched asleep, eyes
> closed as gentle curves, head tucked slightly, tiny paper "z z z" shapes
> floating above (shapes only, no letters), full body, centered

## 2. The Chart — map background (the screen players see most)

**chart-map-bg** (1280×800 or 16:10)
> Vibrant flat paper-cutout illustration for a children's game, layered
> construction-paper collage style, hard offset paper, saturated tropical palette of bright turquoise, 
> clean shapes, cheerful and eye-catching, no gradients, no photorealism, no text, plain solid background
> A wide open bright tropical sea made of layered cut paper, vivid turquoise water with subtle crescent
> paper wave shapes, no labels, no text, 16:10 wide composition

## 3. Island backdrops (16:10, one per island)

**island-harbor-bg** — Harbor of Groups
> [style block] + A sunny island harbor scene: wooden dock in warm honey
> browns, stacks of cargo crates, a small pier over bright turquoise water,
> palm trees with lime green paper fronds, coral pennant flags on strings,
> wide 16:10 composition with empty space in the center foreground for
> gameplay, no characters, no text

**island-reef-bg** — Rhythm Reef
> [style block] + A playful coral reef lagoon: rows of wooden posts rising
> from shallow bright turquoise water, coral formations in hot pink and
> orange paper layers, golden sand shore, a big paper drum on the beach,
> wide 16:10 composition with empty space center for gameplay, no
> characters, no text

**island-mills-bg** — Splitwood Mills
> [style block] + A cozy lumber mill on a forested island: wooden watermill
> with a turning wheel, stacked timber planks in warm browns and gold,
> pine trees in two shades of green paper, sawdust piles, a workbench in
> the foreground, wide 16:10 composition with empty space center for
> gameplay, no characters, no text

**island-cove-bg** — Fairshare Cove
> [style block] + A bustling little market cove: colorful paper market stalls
> with striped coral and gold awnings along a curved golden beach, small
> wooden boats pulled ashore, bright turquoise bay, wide 16:10 composition
> with empty space center for gameplay, no characters, no text

## 4. Island Chart thumbnails (one per island, 280×240)

Same isolated-subject treatment as the mascot sheet and customers above — plain
solid background, generated once per island. The Chart button's mastery-glow
CSS treatment carries the awake/asleep distinction, so there's no separate
awake variant to generate here (see ticket #24).

**island-thumb-harbor** — Harbor of Groups
> [style block] + A small tropical island floating with nothing around it,
> seen from a slight angle: a short wooden dock jutting from its shore, a
> couple of stacked cargo crates, one palm tree with lime green fronds, a
> small coral pennant flag on a stick at the peak, compact single-island
> composition, full island visible, centered

**island-thumb-reef** — Rhythm Reef
> [style block] + A small tropical island floating with nothing around it,
> seen from a slight angle: a ring of wooden posts rising from the shallows
> at its edge, a patch of coral in hot pink and orange, one palm tree with
> lime green fronds, a small coral pennant flag on a stick at the peak,
> compact single-island composition, full island visible, centered

**island-thumb-mills** — Splitwood Mills
> [style block] + A small tropical island floating with nothing around it,
> seen from a slight angle: a tiny wooden watermill with a turning wheel, a
> small stack of timber planks, one pine tree in deep green, a small coral
> pennant flag on a stick at the peak, compact single-island composition,
> full island visible, centered

**island-thumb-cove** — Fairshare Cove
> [style block] + A small tropical island floating with nothing around it,
> seen from a slight angle: one striped coral-and-gold market stall, a small
> wooden boat pulled onto its beach, one palm tree with lime green fronds, a
> small coral pennant flag on a stick at the peak, compact single-island
> composition, full island visible, centered

## 5. Island customers (one distinct animal per island)

**customer-otter** (Harbor of Groups)
> [style block] + A friendly sea otter dockworker character in warm brown
> paper with a golden yellow bandana, holding a small clipboard made of
> paper, hopeful smile, full body, centered

**customer-heron** (Rhythm Reef)
> [style block] + An elegant tall heron musician character in white and
> turquoise paper with long coral legs, a tiny drum slung at its side,
> full body, centered

**customer-beaver** (Splitwood Mills)
> [style block] + A sturdy cheerful beaver carpenter character in warm brown
> paper with a golden hard hat and a pencil behind one ear, full body,
> centered

**customer-crab** (Fairshare Cove)
> [style block] + A bright coral red crab merchant character with big
> friendly eyes, one claw raised in greeting, wearing a tiny golden paper
> visor, full body, centered

## 6. Gameplay objects

**boat-player** (replaces existing placeholder)
> [style block] + A small jaunty wooden courier sailboat seen from a
> three-quarter angle, cream paper sail with a bold coral stripe, warm
> honey-brown hull, a tiny turquoise pennant flag at the top of the mast,
> full boat visible, facing slightly right, centered

## 7. Title art

The two assets here stack: `title-screen-bg` fills the stage, `logo-wordmark`
sits on top of it at 640px wide, dead center. Generate the backdrop with **no
style reference at all**:

```
node scripts/generate-assets.mjs title-screen-bg
```

That is the opposite of the advice everywhere else in this pack, and it was
learned the hard way — two references were tried and both wrecked the frame:

- `--ref logo-wordmark.png` (the obvious choice, since the wordmark sits on
  top of this image) put **dark letterbox bars across the top and bottom**.
  That asset is lettering on a solid black background, and Ideogram copied the
  black in as framing.
- `--ref island-harbor-bg.png` (a same-class backdrop) produced a **wooden
  picture frame around the whole image**, plus foliage in all four corners.
  The harbor scene brackets its edges with palm trunks, and the model read
  that edge treatment as "this image has a border".

Both are fatal on a full-bleed stage. A style reference teaches composition as
much as palette, and what this asset needs — empty middle, nothing at the edges
— is the one thing no other asset in the pack demonstrates.

**This entry also does not use `[style block]`,** for the same underlying
reason. The shared block asks for `layered construction-paper collage` in a
`saturated tropical palette of bright turquoise, hot coral, sunny golden
yellow, and lush lime green`, with `bold dark brown outlines`. Ideogram
satisfies that by filling whatever space is unoccupied with layered coloured
bands — so an open sky is precisely what the block forbids. Three attempts to
talk it out of that from the prompt body failed, and negative phrasing ("no
stripes, no coral or orange in the sky") made it reliably worse: naming an
element summons it.

`chart-map-bg` hit this first and solved it the same way — it inlines a
hand-edited block that drops the brown outlines and cuts the palette to
turquoise alone. That is the sanctioned pattern for a backdrop whose job is to
be empty: **subject assets keep the shared block; empty backdrops narrow the
palette to the two or three colours they actually contain.** Everything else in
the block stays word-for-word, so the paper-cutout family resemblance holds.

They stay separate assets. Folding the lettering into the backdrop would
re-roll the letterforms — the highest-variance part of any generation — every
time the sea needs a tweak, demote the page's `<h1>` to a decorative image, and
give up the live `drop-shadow(5px 5px 0 var(--ink))` and `.tilt-l` treatment
the wordmark gets as a cutout.

**title-screen-bg** (1280×800, the fixed stage size)
> Vibrant flat paper-cutout illustration for a children's game, layered
> construction-paper collage style, hard offset paper, visible paper grain, a
> calm palette of pale sky blue and bright turquoise, with warm golden sand
> and green palm leaves appearing only on the two small islands, clean
> shapes, cheerful, no gradients, no photorealism, no text, plain solid
> background
> A rich layered seascape that still leaves its middle wide open: the top
> half a broad sheet of pale sky blue, completely empty across the upper
> center, with a golden paper sun and a ring of cut-paper rays in the top
> left corner, a small flock of tiny simple paper birds high in the top right
> corner, and two or three soft rounded paper clouds hugging the very top
> left and top right corners only; a low straight horizon strung with a row
> of fogged blue-grey island silhouettes at several different sizes and
> distances; below it the water built from four or five stacked bands of
> turquoise and deeper blue, each cut with a pale paper foam edge, with
> scattered small crescent ripples and a few pale shallow reef patches; one
> small low sandy island carrying two green palm trees and a couple of
> rounded rocks tucked into the bottom left corner, and a matching one
> tucked into the bottom right corner, both compact and hugging their corners
> so the open water between them stays clear; wide 16:10 composition

The empty upper center is where the wordmark and tagline land — keep it clear.
The two corner islands sit behind the boat (bottom left) and the parrot
(bottom right), which are composited over them at `left: 110px` and
`right: 130px` respectively (see `screens.css`), so they are deliberately low
and compact. If a regeneration returns islands tall enough to crowd either
cutout, re-roll rather than accept.

**logo-wordmark** (900×300, generated at 3:1 — see note below)
> Vibrant flat paper-cutout illustration for a children's game, layered
> construction-paper collage style, bold dark brown outlines, hard offset
> paper shadows, a warm palette of hot coral, sunny golden yellow, cream and
> lush lime green, clean shapes, cheerful and eye-catching, no gradients, no
> photorealism, plain solid background
> Whimsical hand-cut paper letters spelling "ISLE MULTIPLY" in chunky rounded
> letterforms, every letter filled in warm colours only — hot coral, sunny
> golden yellow and cream — and every single letter carrying a thick warm
> dark brown paper outline right around its edge, that dark brown edge being
> the outermost part of every letter, the letters on
> separate paper layers with hard offset shadows, on a plain solid black
> background, a very wide letterbox composition, the words set small and
> centered so
> they occupy only the middle third of the total width, with the entire
> outer third of the picture on the left and the entire outer third on the
> right left as empty black field, the word floating as a small island of
> colour in the centre of a very large black rectangle, no letters touching
> or near the edges

Note: this asset is sized **900×300 — exactly 3:1 — on purpose.** It used to
be 800×300, which is 2.667:1, and `nearestAspectRatio` resolved that to
Ideogram's `3x1`; the `fit: "cover"` resize then trimmed 11% of the width to
get back to 2.667:1 and repeatedly sliced the first and last letters clean
off. Four separate re-rolls came back cut, and no amount of "leave wide
margins" wording survived the crop, because Ideogram fills the frame it is
given. At exactly 3:1 the resize is a pure scale and crops nothing.

If this ever needs different dimensions, keep them on one of the ratios in
`scripts/lib/aspectRatio.mjs`, or the crop comes back.

**Judging a roll.** Ideogram's spelling is a lottery, so expect to re-roll —
but two of the three ways a roll fails are measurable from the alpha channel,
not the eye, and both fooled a visual check at least once:

1. **Clipping** — the alpha bounding box must leave a margin on all four
   sides. Zero margin means ink runs off the edge.
2. **A panel behind the letters** — Ideogram likes to draw a card behind the
   word, and chroma-key only removes near-black, so a green, brown or blue
   one survives. Letters leave gaps; a panel fills its own bounding box. If
   opaque pixels are more than about 65% of the bounding box area, there is a
   panel. An inset panel passes the margin test, so this check is the one
   that catches it.
3. **A pale halo around the letters** — a light sticker-style ring drawn
   outside the brown outline. Walk each row, take the first opaque pixel at
   every ink boundary, and measure its luminance: the dark brown outline
   should be outermost, so most boundary pixels should be dark. Below about
   70% dark, there is a halo. This one is easy to miss by eye against a pale
   backdrop — it reads as a soft glow rather than a defect — and it survived
   several rounds of visual review before being measured.

Only spelling needs eyes. Three consecutive rolls came back with panels at
78%, 86% and 98% fill before one landed at 62%; the halo scored 0.04 dark
edges where a good roll scores 0.97.

**Do not name a colour you do not want in the image.** The halo was
self-inflicted: the prompt used to explain that the letters must stay legible
"when placed on a pale blue sky", and Ideogram duly painted a pale blue ring
around every letter. Removing that clause fixed it on the next roll. The
prompt now states what the letters are — brown edge outermost — and says
nothing about what they will sit on. Same lesson as the sky bands and the
background panels: describing context or absence gets it drawn.


---

## Priority order (if you only generate a few)

1. **parrot-idle + parrot-cheer** — the mascot is in every screen and every
   celebration; biggest emotional payoff per image.
2. **chart-map-bg** — the hub screen, seen between every delivery run.
3. **island-harbor-bg** — the first island; it sets the demo's first impression.
4. Everything else is gravy — placeholders will carry Wednesday fine.

## Handoff back to Claude Code

Drop generated images anywhere in the project (e.g. `assets/generated/`) and
say which inventory name each one is. I'll background-remove, crop, resize to
the inventory dimensions, optimize, and place them in `public/img/` — the game
picks them up with zero code changes.
