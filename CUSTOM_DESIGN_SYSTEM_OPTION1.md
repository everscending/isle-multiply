# Design Direction Option 1: "Paperlight"

**Status:** Parked for consideration — not yet adopted. Companion to [CUSTOM_DESIGN_SYSTEM.md](CUSTOM_DESIGN_SYSTEM.md), which covers the process for building any design system without looking vibe-coded. This doc is one concrete art direction produced from that process.

## The name

**Paperlight**: a flat paper world where light is the rarest resource — and the only way to earn it is mastery. The name encodes the two halves of the system: *paper* (storybook cutout base) and *light* (a single painterly glow effect, strictly rationed).

## Origin

Ideation started from an affinity for the Prodigy Math / League of Legends aesthetic — stylized painterly fantasy: hand-painted rendering, strong silhouettes, jewel tones, magic-as-light, UI as in-world artifacts. Full painterly was rejected for this project because it's the most asset-hungry direction possible on a 2.5-day timeline, and half-executed painterly reads as inconsistent (vibe-coded from a different direction). Paperlight keeps painterly's best emotional beat — magic-as-light — and spends it in exactly one place.

## Core concept

The world is 100% storybook cutout. The game owns exactly one painterly effect — the glow — and it is spent exclusively on mastery. Because it's the only luminous thing a kid ever sees, light *is* the meaning: glow = mastered. This is the product stance ("rewards tied to demonstrated mastery, not grind") rendered as art direction.

## The two layers

### Paper (the base — everything, always)

- Flat solid fills, no gradients on any surface
- Thick dark outlines (3-4px, single warm dark: `#3a2e2a`)
- Depth via hard offset shadows — a solid darker shade shifted down (`box-shadow: 0 4px 0 <darker>`), never blur
- Button presses collapse the offset (translateY + shadow shrink) — tactile, paper-on-paper
- Slight rotations (±2°) on cards and characters — hand-placed, not grid-perfect
- High-key daytime palette; layered rounded landscape shapes with outlined top edges
- Characters: single blob silhouette + flat belly shape + dot eyes + stroked mouth. Silhouette-first, readable at distance

### Light (the exception — mastery only)

- One reusable `mastery-glow` treatment: radial bloom (`radial-gradient` circle), soft drop-shadow halo, slow-rotating light rays, gentle scale pulse (~1.6s)
- **The glow budget (hard rule):** glow may only touch mastery artifacts — the mastery star/pip, an evolving creature, a map region lighting up. Never buttons, never ordinary correct-answer feedback, never decoration, never ambience. If glow appears anywhere else, the system is broken.
- Ordinary correct answers get paper-native rewards: squash-and-stretch, bounce, flat star pop
- Glow color is the palette's single reserved accent (warm gold `#ffd65c` family)

## Working tokens (from the mocks)

| Token | Value | Role |
|---|---|---|
| `--paper-sky` | `#8ed1e8` | Scene background |
| `--paper-grass-1` | `#7bc96f` | Landscape near |
| `--paper-grass-2` | `#5bae5b` | Landscape far |
| `--paper-card` | `#fff6e3` | Cards / question surfaces |
| `--paper-ink` | `#3a2e2a` | Outlines + primary text |
| `--paper-blue` | `#5db3e6` / press `#2d7bad` | Answer chip |
| `--paper-green` | `#63c98e` / press `#35915f` | Answer chip |
| `--paper-coral` | `#f37e5f` / press `#bf4f33` | Answer chip |
| `--paper-mascot` | `#f09e54` + belly `#ffd9a8` | Character |
| `--light-gold` | `#ffd65c` (bloom `rgba(255,214,92,…)`) | RESERVED: mastery only |

Typography: rounded kid-friendly display (Fredoka / Baloo class) for numbers and headings; weights 400/500 only. Motion: one easing family; squash-and-stretch on interaction; the pulse animation belongs to mastery-glow alone.

## Why this wins on the timeline

Day-to-day building is cheap flat CSS that cannot drift into inconsistency. The entire light layer is ~20 lines (one gradient, one drop-shadow, two keyframes) packaged as a single reusable component. Flat fills also survive low-end iPads — no blur/glow compositing costs in regular play.

## Interview line

Prodigy and League use glow everywhere as spectacle; Paperlight rations it as information. In this game, light is data: if something glows, a child earned it.

## Open questions before adoption

- Does the world fiction (creature garden? quest map? single screen?) fit a paper diorama? (Structure is undecided — this aesthetic works for any of them; it does not require open world.)
- Mascot species/character and the mastery artifact (star vs. gem vs. creature evolution)
- Final palette pass against WCAG contrast for kid-legibility
