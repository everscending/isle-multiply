import { describe, expect, it } from 'vitest';
import { selectTool } from './toolSelection';

describe('selectTool', () => {
  it('tapping an unearned peg is inert, whatever is currently selected', () => {
    expect(selectTool(null, 'crate-grid', 'unearned')).toBeNull();
    expect(selectTool('skip-drum', 'crate-grid', 'unearned')).toBe('skip-drum');
  });

  it('tapping an earned tool with nothing selected picks it up', () => {
    expect(selectTool(null, 'crate-grid', 'earned')).toBe('crate-grid');
  });

  it('tapping the already-selected tool puts it back down', () => {
    expect(selectTool('crate-grid', 'crate-grid', 'earned')).toBeNull();
  });

  it('tapping a different earned tool swaps the selection', () => {
    expect(selectTool('crate-grid', 'skip-drum', 'earned')).toBe('skip-drum');
  });

  it('a worn tool is exactly as tappable as an earned one', () => {
    expect(selectTool(null, 'splitter', 'worn')).toBe('splitter');
    expect(selectTool('splitter', 'splitter', 'worn')).toBeNull();
  });
});
