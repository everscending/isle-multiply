// Rendered-markup checks for the Chart screen's generated art (ticket #24):
// chart-map-bg replaces the code-drawn .chart-waves gradient, and each real
// island's node loads its island-thumb-* image instead of the inline
// IslandArt SVG. Same react-dom/server approach as IslandBackdrop.test.tsx
// (ADR-0003 — no component-test rig).
//
// Reads public/img and assets/svg straight off disk, resolved off this file
// (not the cwd), same as IslandBackdrop.test.tsx.
/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ChartScreen } from './ChartScreen';
import { ISLANDS, ISLAND_ORDER } from '../engine/skills';
import { initProgress } from '../engine/mastery';

const fromRoot = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const baseProps = {
  playerName: 'Skip',
  progress: initProgress(),
  lifetimeDeliveries: 1,
  onSailIn: () => {},
};

describe('ChartScreen art', () => {
  it('loads chart-map-bg as the screen background, 1x and @2x via srcSet', () => {
    const markup = renderToString(<ChartScreen {...baseProps} />);
    expect(markup).toContain('src="/img/chart-map-bg.png"');
    expect(markup).toContain('srcSet="/img/chart-map-bg.png 1x, /img/chart-map-bg@2x.png 2x"');
    expect(markup).not.toContain('chart-waves');
  });

  it('the chart-map-bg PNG exists in public/img, 1x and @2x', () => {
    expect(existsSync(fromRoot('public/img/chart-map-bg.png')), 'missing 1x PNG — run npm run assets').toBe(true);
    expect(existsSync(fromRoot('public/img/chart-map-bg@2x.png')), 'missing @2x PNG — run npm run assets').toBe(true);
  });

  it('loads a distinct island-thumb image per released island, 1x and @2x via srcSet', () => {
    const markup = renderToString(<ChartScreen {...baseProps} />);
    for (const id of ISLAND_ORDER.filter((id) => ISLANDS[id].released)) {
      expect(markup).toContain(`src="/img/island-thumb-${id}.png"`);
      expect(markup).toContain(`srcSet="/img/island-thumb-${id}.png 1x, /img/island-thumb-${id}@2x.png 2x"`);
    }
  });

  it('does not render Fairshare Cove\'s thumb while it is hidden from the Chart (ticket #25)', () => {
    const markup = renderToString(<ChartScreen {...baseProps} />);
    expect(markup).not.toContain('island-thumb-cove');
  });

  it('every island-thumb PNG exists in public/img, 1x and @2x — a 404 thumbnail must be rejected', () => {
    for (const id of ISLAND_ORDER) {
      expect(existsSync(fromRoot(`public/img/island-thumb-${id}.png`)), `missing 1x PNG for ${id} — run npm run assets`).toBe(true);
      expect(existsSync(fromRoot(`public/img/island-thumb-${id}@2x.png`)), `missing @2x PNG for ${id} — run npm run assets`).toBe(true);
    }
  });

  it('every island-thumb source SVG resolves its tokens and stays on the 280x240 grid', () => {
    for (const id of ISLAND_ORDER) {
      const svg = readFileSync(fromRoot(`assets/svg/island-thumb-${id}.svg`), 'utf8');
      expect(svg, `${id}: var() will rasterize to black through sharp`).not.toContain('var(');
      expect(svg, `${id}: thumbnail must stay on the 280×240 stage grid`).toContain('viewBox="0 0 280 240"');
    }
  });
});
