// Flat, single-colour glyphs (currentColor) for the tool rack — no emoji, no
// icon font. Shapes are literal small props from the fiction: a grid of
// crates, a drumhead and sticks, a hand mirror, a sawn plank, a spyglass.

import type { ToolId } from '../engine/tools';

export function ToolIcon({ id }: { id: ToolId }) {
  switch (id) {
    case 'crate-grid':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden fill="currentColor">
          <rect x="2" y="2" width="9" height="9" rx="1.5" />
          <rect x="13" y="2" width="9" height="9" rx="1.5" />
          <rect x="2" y="13" width="9" height="9" rx="1.5" />
          <rect x="13" y="13" width="9" height="9" rx="1.5" />
        </svg>
      );
    case 'skip-drum':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <ellipse cx="12" cy="8" rx="9" ry="4" fill="currentColor" stroke="none" />
          <path d="M3 8v6c0 2.2 4 4 9 4s9-1.8 9-4V8" fill="none" />
          <path d="M6 3l4 5M18 3l-4 5" />
        </svg>
      );
    case 'mirror':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden fill="currentColor">
          <ellipse cx="12" cy="9" rx="7.5" ry="8.5" />
          <rect x="10.5" y="17" width="3" height="6" rx="1.2" />
        </svg>
      );
    case 'splitter':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="8.5" height="10" rx="1.2" fill="currentColor" stroke="none" />
          <rect x="13.5" y="7" width="8.5" height="10" rx="1.2" fill="currentColor" stroke="none" />
          <path d="M12 3v18" strokeDasharray="3 3" />
        </svg>
      );
    case 'back-spyglass':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden fill="currentColor">
          <path d="M2 17l6-11 12 4.5-15.5 9L2 17z" />
          <circle cx="20" cy="9.5" r="3" />
        </svg>
      );
  }
}
