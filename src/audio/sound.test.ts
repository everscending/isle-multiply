// Default (node) environment — no `window`, no `AudioContext`, matching
// jsdom's own lack of Web Audio support. This is the "sound is an
// enhancement, not a dependency" contract: nothing here may throw.

import { describe, expect, it } from 'vitest';
import { playDrumHit } from './sound';

describe('playDrumHit with no AudioContext available', () => {
  it('does not throw', () => {
    expect(() => playDrumHit()).not.toThrow();
  });
});
