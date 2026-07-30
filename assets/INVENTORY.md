# Isle Multiply — Asset Inventory

Every visual the game needs. Status: `svg` = vector source exists in `assets/svg/`,
`gen` = candidate for external painterly generation (see `ASSET_PROMPTS.md`),
`todo` = not started. **HERO** marks the high-visibility assets worth painterly art.

Style: vibrant paper-cutout ("Paperlight, tropical"). Saturated turquoise/coral/gold,
3-4px `#3a2e2a` outlines, hard offset shadows, flat fills. Gold glow `#ffd65c`
reserved for the 3 mastery moments only.

## Characters (HERO)

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| parrot-idle | 256×256 | svg | First mate, default pose. Placeholder built. |
| parrot-cheer | 256×256 | todo/gen | Wings up, correct-answer celebration |
| parrot-think | 256×256 | todo/gen | Head tilt, shown during hints |
| parrot-sleep | 256×256 | todo/gen | Perched, eyes closed — idle timeout |
| captain-avatar | 192×192 | todo | Player stand-in on the Chart (small, can stay simple) |
| customer-otter | 224×224 | todo/gen | Harbor of Groups customer |
| customer-heron | 224×224 | todo/gen | Rhythm Reef customer |
| customer-beaver | 224×224 | todo/gen | Splitwood Mills customer |
| customer-crab | 224×224 | todo/gen | Fairshare Cove customer |

## Island key art (HERO)

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| island-harbor-bg | 1280×800 | svg/gen | Harbor of Groups scene backdrop. Placeholder built. |
| island-reef-bg | 1280×800 | svg/gen | Rhythm Reef scene backdrop. Placeholder built. |
| island-mills-bg | 1280×800 | svg/gen | Splitwood Mills scene backdrop. Placeholder built. |
| island-cove-bg | 1280×800 | svg/gen | Fairshare Cove scene backdrop. Placeholder built. |
| island-fogged | 320×280 | todo | Fog-wrapped island silhouette for the Chart |
| chart-map-bg | 1280×800 | todo/gen | The Chart: parchment sea map, HERO of heroes |
| island-thumb-harbor | 280×240 | svg/gen | Chart thumbnail. Placeholder built. Single image; awake expressed via mastery-glow, no asleep/awake variants |
| island-thumb-reef | 280×240 | svg/gen | Chart thumbnail. Placeholder built. Single image; awake expressed via mastery-glow, no asleep/awake variants |
| island-thumb-mills | 280×240 | svg/gen | Chart thumbnail. Placeholder built. Single image; awake expressed via mastery-glow, no asleep/awake variants |
| island-thumb-cove | 280×240 | svg/gen | Chart thumbnail. Placeholder built. Single image; awake expressed via mastery-glow, no asleep/awake variants |

## Gameplay objects

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| boat-player | 320×220 | svg | Courier boat, sails the Chart. Placeholder built. |
| crate-empty | 160×160 | svg | Cargo crate w/ visible slots. Placeholder built. |
| crate-full | 160×160 | todo | Filled crate, lid on |
| cargo-coconut | 96×96 | svg | Drag item. Placeholder built. |
| cargo-fish | 96×96 | todo | Drag item variant |
| cargo-plank | 128×64 | todo | Splitwood Mills unit |
| plank-grid | 640×480 | todo | 7×8 sawable plank (likely code-drawn grid) |
| saw-blade | 128×128 | todo | Draggable saw line handle |
| drum | 160×160 | todo | Rhythm Reef beat source |
| reef-post | 96×140 | todo | Numbered hop post |
| shipment-pile | 320×240 | todo | Fairshare Cove pile of goods |
| customer-box | 140×140 | todo | Fairshare deal target |
| order-card | 420×280 | todo | "I need 7×8 planks!" parchment card |
| letter-envelope | 200×150 | todo | Sealed letter (story delivery) |
| letter-open | 480×360 | todo | Opened letter w/ writing area |

## Tools (the mastery rewards)

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| tool-crate-grid | 112×112 | todo | Icon + "worn" variant |
| tool-skip-drum | 112×112 | todo | Icon + worn variant |
| tool-splitter | 112×112 | todo | Icon + worn variant |
| tool-back-spyglass | 112×112 | todo | Icon + worn variant |
| tool-locked | 112×112 | todo | Silhouette + padlock |

## UI chrome & FX

| Asset | Size (1x) | Status | Notes |
|---|---|---|---|
| btn-sail-in | 280×90 | todo | Primary Chart action |
| delivery-dot | 48×48 | todo | Run progress (empty/filled/current) |
| wake-trail | 640×120 | todo | Dashed boat trail on Chart |
| glow-burst | 512×512 | todo | THE gold mastery glow (one of 3 uses) |
| confetti-scrap | 64×64 | todo | Paper scraps, 4 color variants |
| meter-growth | 320×64 | todo | Harbor Arrival skill meter |
| fog-patch | 480×360 | todo | Soft fog overlay for unrevealed islands |
| rotate-prompt | 400×400 | todo | "Turn your device" portrait screen |
| title-screen-bg | 1280×800 | todo/gen | Title screen backdrop (HERO). Sits under `logo-wordmark`, in place of the CSS `.title-waves` plate — which the Prologue still uses |
| logo-wordmark | 900×300 | todo/gen | "Isle Multiply" title art (HERO). Exactly 3:1 so Ideogram's 3x1 output is never cropped |

**Count: ~46 assets** (some with variants). Wednesday build ships on `svg` +
code-drawn; `gen` items are drop-in upgrades — same filename, better pixels.
