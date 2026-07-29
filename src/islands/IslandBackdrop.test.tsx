// Rendered-markup checks for IslandBackdrop, via react-dom/server (no
// component-test rig — ADR-0003). Each island must load its own rasterized
// backdrop from public/img (ticket #22), sourced from a var()-free SVG in
// assets/svg so sharp never rasterizes an unresolved token to black.
//
// Reads assets/svg and public/img straight off disk — needs Node's ambient
// types, which the app tsconfig deliberately leaves out, so they're pulled in
// locally (same as harborPaint.test.ts). Paths resolve off this file, not the
// cwd, so the suite passes from any working directory.
/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { IslandBackdrop } from './IslandBackdrop';
import { ISLAND_ORDER } from '../engine/skills';

const SRC_PATTERN = /src="\/img\/(island-[a-z]+-bg\.png)"/;
const fromRoot = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

describe('IslandBackdrop', () => {
  it('loads a distinct rasterized backdrop per island from public/img', () => {
    const srcs = ISLAND_ORDER.map((id) => {
      const markup = renderToString(<IslandBackdrop id={id} />);
      const match = markup.match(SRC_PATTERN);
      expect(match, `no /img backdrop src for ${id}: ${markup}`).toBeTruthy();
      return match![1];
    });
    expect(new Set(srcs).size).toBe(ISLAND_ORDER.length);
  });

  it('serves the retina @2x variant via srcSet', () => {
    for (const id of ISLAND_ORDER) {
      const markup = renderToString(<IslandBackdrop id={id} />);
      const file = markup.match(SRC_PATTERN)![1].replace('.png', '');
      expect(markup).toContain(`srcSet="/img/${file}.png 1x, /img/${file}@2x.png 2x"`);
    }
  });

  it('every referenced PNG exists in public/img, 1x and @2x — a 404 backdrop must be rejected', () => {
    for (const id of ISLAND_ORDER) {
      expect(existsSync(fromRoot(`public/img/island-${id}-bg.png`)), `missing 1x PNG for ${id} — run npm run assets`).toBe(true);
      expect(existsSync(fromRoot(`public/img/island-${id}-bg@2x.png`)), `missing @2x PNG for ${id} — run npm run assets`).toBe(true);
    }
  });

  it('every source SVG resolves its tokens — var() left for the rasterizer must be rejected', () => {
    for (const id of ISLAND_ORDER) {
      const svg = readFileSync(fromRoot(`assets/svg/island-${id}-bg.svg`), 'utf8');
      expect(svg, `${id}: var() will rasterize to black through sharp`).not.toContain('var(');
      expect(svg, `${id}: backdrop must stay on the 1280×800 stage grid`).toContain('viewBox="0 0 1280 800"');
    }
  });

  it('never intercepts taps — the backdrop layer stays pointer-events: none', () => {
    // The img itself is inert (empty alt, no handlers); what guards the answer
    // chips and tool rack is the wrapper's pointer-events rule in screens.css.
    const screensCss = readFileSync(fromRoot('src/styles/screens.css'), 'utf8');
    const rule = screensCss.match(/\.island-backdrop\s*\{([^}]*)\}/);
    expect(rule, 'no .island-backdrop rule found in screens.css').toBeTruthy();
    expect(rule![1]).toContain('pointer-events: none');
    for (const id of ISLAND_ORDER) {
      expect(renderToString(<IslandBackdrop id={id} />)).not.toContain('pointer-events');
    }
  });

  it('is inert decoration — empty alt, no interactive elements', () => {
    for (const id of ISLAND_ORDER) {
      const markup = renderToString(<IslandBackdrop id={id} />);
      expect(markup).toContain('alt=""');
      expect(markup).not.toMatch(/<(button|a|input)\b/);
    }
  });
});
