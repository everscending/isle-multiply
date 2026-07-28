# Isle Multiply

A K-5 math game for Nerdy (Gauntlet Week 4): grades 4-5 multiplicative reasoning
as an island trade-route adventure. React + TypeScript + Vite; no backend (v1).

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
