// Sound effects synthesized in code — no audio assets, no dependency. This
// keeps things playable offline and costs nothing in bundle size. Framework-
// agnostic (no React import) per the engine/ one-way-dependency convention
// (ARCHITECTURE.md §3): components import this, never the other way round.
//
// Sound is an enhancement, never a dependency — every entry point here must
// swallow its own failures (no AudioContext, a suspended context, a browser
// that refuses to construct one) rather than let a gameplay action throw.

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** A short, low percussive hit — the Rhythm Reef drum, one per beat. */
export function playDrumHit(): void {
  try {
    const audio = getContext();
    if (!audio) return;
    if (audio.state === 'suspended') void audio.resume().catch(() => {});

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  } catch {
    // Sound is enhancement-only; never let it break the visual sequence.
  }
}
