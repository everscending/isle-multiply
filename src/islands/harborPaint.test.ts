// Regression test for ticket #21: `.harbor-hint` and `.harbor-tally` sit
// directly over the Harbor backdrop's heaviest paint (the dock art — a
// rasterized PNG since ticket #22), same as `.island-chart-btn` did for
// ticket #19 — without forcing
// their own compositor layer from first paint, their initial raster is
// silently dropped (starved by that sibling paint) and they never appear,
// since neither has an `:active` state to force a later repaint the way the
// chart button does. Confirmed live: setting `will-change` on either element
// after mount makes it appear immediately, with no other change.
//
// jsdom can't reproduce the raster race itself (it doesn't paint), so this
// pins the fix at the CSS level instead — the same shape as `.island-chart-btn`'s
// existing rule.
//
// Reads screens.css straight off disk rather than importing it (Vite/Vitest
// treat CSS module imports as styling, not data, and stub their contents in
// tests) — needs Node's ambient types, which the app tsconfig deliberately
// leaves out (browser code has no business seeing them), so they're pulled
// in locally instead of widening that config for the whole app.
/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const screensCss = readFileSync(fileURLToPath(new URL('../styles/screens.css', import.meta.url)), 'utf8');

const ruleBody = (selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = screensCss.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`no rule found for ${selector}`);
  return match[1];
};

describe('Harbor of Groups: hint/tally force their own compositor layer (ticket #21)', () => {
  for (const selector of ['.harbor-hint', '.harbor-tally']) {
    it(`${selector} sets will-change: transform so its first paint is never starved`, () => {
      expect(ruleBody(selector)).toMatch(/will-change:\s*transform/);
    });
  }
});
