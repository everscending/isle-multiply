// Flat paper-cutout scenery behind the play area — sky/water plus one prop
// cluster that makes each island read as itself at a glance (dock, reef
// posts, watermill, market stalls). Loaded from the same asset pipeline as
// every other image in the game: source SVG in assets/svg/island-*-bg.svg →
// `npm run assets` → public/img/. The switch stays one case per island so
// the painterly hero art tracked in assets/INVENTORY.md (island-*-bg, gen)
// swaps in by touching a single case — or just replacing the PNG file.

import type { IslandId } from '../engine/skills';

function BackdropImg({ name }: { name: string }) {
  return (
    <img
      src={`/img/${name}.png`}
      srcSet={`/img/${name}.png 1x, /img/${name}@2x.png 2x`}
      alt=""
      width={1280}
      height={800}
    />
  );
}

export function IslandBackdrop({ id }: { id: IslandId }) {
  switch (id) {
    case 'harbor':
      return <BackdropImg name="island-harbor-bg" />;
    case 'reef':
      return <BackdropImg name="island-reef-bg" />;
    case 'mills':
      return <BackdropImg name="island-mills-bg" />;
    case 'cove':
      return <BackdropImg name="island-cove-bg" />;
  }
}
