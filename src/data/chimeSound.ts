let userGestureRegistered = false;
let audioCtx: AudioContext | null = null;
let listenersAttached = false;

/**
 * Registers once on window so browser autoplay rules are strictly respected:
 * notification chimes only play after an explicit pointer or keyboard interaction.
 */
export function registerAudioGestureUnlock(): void {
  if (typeof window === 'undefined' || listenersAttached) return;
  listenersAttached = true;

  const markInteracted = () => {
    userGestureRegistered = true;
    window.removeEventListener('pointerdown', markInteracted, true);
    window.removeEventListener('keydown', markInteracted, true);
  };

  window.addEventListener('pointerdown', markInteracted, true);
  window.addEventListener('keydown', markInteracted, true);
}

export function markUserAudioInteraction(): void {
  userGestureRegistered = true;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state !== 'closed') return audioCtx;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

/**
 * Synthesizes a delicate, pleasant, non-looping 3-note celestial twinkle chime
 * using pure Web Audio oscillators (~380ms total duration).
 */
export function playTwinkleChime(volume01 = 0.45, enabled = true): boolean {
  if (!enabled || volume01 <= 0.01) return false;
  if (!userGestureRegistered) return false;

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const baseGain = Math.min(1, Math.max(0, volume01)) * 0.18;
    const now = ctx.currentTime;
    // Soft celesta triad: E6 -> B6 -> G#7
    const notes = [1318.51, 1975.53, 2637.02];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const stop = start + 0.24;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(baseGain * (idx === 2 ? 0.72 : 1), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(stop + 0.02);
    });
    return true;
  } catch {
    return false;
  }
}
