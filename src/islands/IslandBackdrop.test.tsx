// Rendered-markup checks for IslandBackdrop, via react-dom/server (no
// component-test rig — ADR-0003). Each island must render its own scene
// (ticket #16), built only from tokens.css custom properties, never a
// hardcoded hex literal that could drift from the palette.

import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { IslandBackdrop } from './IslandBackdrop';
import { ISLAND_ORDER } from '../engine/skills';

const HEX_LITERAL = /#[0-9a-fA-F]{3,8}\b/;

describe('IslandBackdrop', () => {
  it('renders a distinct scene for every island', () => {
    const markup = ISLAND_ORDER.map((id) => renderToString(<IslandBackdrop id={id} />));
    expect(new Set(markup).size).toBe(ISLAND_ORDER.length);
  });

  it('never hardcodes a hex color — every fill/stroke reads a tokens.css variable', () => {
    for (const id of ISLAND_ORDER) {
      const markup = renderToString(<IslandBackdrop id={id} />);
      expect(markup).not.toMatch(HEX_LITERAL);
    }
  });

  it('is inert decoration — no interactive elements, hidden from the accessibility tree', () => {
    for (const id of ISLAND_ORDER) {
      const markup = renderToString(<IslandBackdrop id={id} />);
      expect(markup).toContain('aria-hidden="true"');
      expect(markup).not.toMatch(/<(button|a|input)\b/);
    }
  });
});
