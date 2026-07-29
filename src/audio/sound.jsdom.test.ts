// @vitest-environment jsdom
//
// jsdom has no real Web Audio implementation, so the happy path is exercised
// against a fake AudioContext that records what was called on it — this is
// the wiring contract (oscillator + gain envelope, started and stopped),
// not a claim about how it sounds.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeParam {
  calls: Array<{ method: string; value: number; time: number }> = [];
  setValueAtTime(value: number, time: number) {
    this.calls.push({ method: 'setValueAtTime', value, time });
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.calls.push({ method: 'exponentialRampToValueAtTime', value, time });
  }
}

class FakeOscillator {
  type = '';
  frequency = new FakeParam();
  started = false;
  stopped = false;
  connect = vi.fn();
  start(_when?: number) {
    this.started = true;
  }
  stop(_when?: number) {
    this.stopped = true;
  }
}

class FakeGain {
  gain = new FakeParam();
  connect = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  currentTime = 0;
  state: 'running' | 'suspended' = 'running';
  destination = {};
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  resume = vi.fn().mockResolvedValue(undefined);

  constructor() {
    FakeAudioContext.instances.push(this);
  }
  createOscillator() {
    const osc = new FakeOscillator();
    this.oscillators.push(osc);
    return osc as unknown as OscillatorNode;
  }
  createGain() {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain as unknown as GainNode;
  }
}

describe('playDrumHit happy path', () => {
  beforeEach(() => {
    FakeAudioContext.instances = [];
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('starts and stops an oscillator routed through a gain envelope', async () => {
    const { playDrumHit } = await import('./sound');
    playDrumHit();

    const ctx = FakeAudioContext.instances[0];
    expect(ctx).toBeDefined();
    const osc = ctx.oscillators[0];
    const gain = ctx.gains[0];
    expect(osc.started).toBe(true);
    expect(osc.stopped).toBe(true);
    expect(osc.connect).toHaveBeenCalledWith(gain);
    expect(gain.connect).toHaveBeenCalledWith(ctx.destination);
  });

  it('reuses a single AudioContext across repeated hits', async () => {
    const { playDrumHit } = await import('./sound');
    playDrumHit();
    playDrumHit();
    expect(FakeAudioContext.instances.length).toBe(1);
  });

  it('resumes a suspended context without throwing', async () => {
    const { playDrumHit } = await import('./sound');
    playDrumHit();
    const ctx = FakeAudioContext.instances[0];
    ctx.state = 'suspended';
    expect(() => playDrumHit()).not.toThrow();
    expect(ctx.resume).toHaveBeenCalled();
  });
});

describe('playDrumHit when AudioContext construction throws', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('no audio hardware');
        }
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('does not throw', async () => {
    const { playDrumHit } = await import('./sound');
    expect(() => playDrumHit()).not.toThrow();
  });
});

describe('playDrumHit when resume() rejects', () => {
  beforeEach(() => {
    class RejectingAudioContext extends FakeAudioContext {
      state: 'running' | 'suspended' = 'suspended';
      resume = vi.fn().mockRejectedValue(new Error('gesture required'));
    }
    FakeAudioContext.instances = [];
    vi.stubGlobal('AudioContext', RejectingAudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('does not throw and does not produce an unhandled rejection', async () => {
    const { playDrumHit } = await import('./sound');
    expect(() => playDrumHit()).not.toThrow();
  });
});

describe('playDrumHit when starting the oscillator throws', () => {
  beforeEach(() => {
    class ThrowingOscillator extends FakeOscillator {
      start(): void {
        throw new Error('cannot start twice');
      }
    }
    class AudioContextWithThrowingStart extends FakeAudioContext {
      createOscillator() {
        const osc = new ThrowingOscillator();
        this.oscillators.push(osc);
        return osc as unknown as OscillatorNode;
      }
    }
    FakeAudioContext.instances = [];
    vi.stubGlobal('AudioContext', AudioContextWithThrowingStart);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('does not throw', async () => {
    const { playDrumHit } = await import('./sound');
    expect(() => playDrumHit()).not.toThrow();
  });
});
