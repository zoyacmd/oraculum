import { isWithinQuietHours } from './companionRules';
import type { CompanionSoundSettings, NotificationPreferences } from '../types/models';
import { playTwinkleChime } from './chimeSound';

let companionAudioCtx: AudioContext | null = null;
let gestureSeen = false;
let listenersBound = false;

export function ensureCompanionAudioUnlock(): void {
  if (typeof window === 'undefined' || listenersBound) return;
  listenersBound = true;
  const unlock = () => {
    gestureSeen = true;
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

export function markCompanionAudioGesture(): void {
  gestureSeen = true;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (companionAudioCtx && companionAudioCtx.state !== 'closed') return companionAudioCtx;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  companionAudioCtx = new Ctor();
  return companionAudioCtx;
}

export interface CompanionSoundContextOpts {
  isQuietWorkSession?: boolean;
  notifPrefs?: NotificationPreferences;
  nowHHMM?: string;
  forcePreview?: boolean;
}

function resolveGain(
  sound: CompanionSoundSettings | undefined,
  channel: 'sfx' | 'purr' | 'notification' | 'celebration',
  opts?: CompanionSoundContextOpts
): number {
  const s: CompanionSoundSettings = {
    masterVolume: sound?.masterVolume ?? 0.4,
    sfxVolume: sound?.sfxVolume ?? 0.65,
    purrVolume: sound?.purrVolume ?? 0.6,
    notificationVolume: sound?.notificationVolume ?? 0.55,
    celebrationVolume: sound?.celebrationVolume ?? 0.65,
    muted: sound?.muted ?? false,
    muteWhileWorking: sound?.muteWhileWorking ?? true,
  };

  if (!opts?.forcePreview) {
    if (!gestureSeen) return 0;
    if (s.muted) return 0;
    if (s.muteWhileWorking && opts?.isQuietWorkSession) return 0;
    if (opts?.notifPrefs?.quietHoursEnabled) {
      const now =
        opts.nowHHMM ??
        (() => {
          const d = new Date();
          return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        })();
      if (
        isWithinQuietHours(
          now,
          opts.notifPrefs.quietHoursStart ?? '22:00',
          opts.notifPrefs.quietHoursEnd ?? '07:30'
        )
      ) {
        return 0;
      }
    }
  }

  const chVol =
    channel === 'purr'
      ? s.purrVolume
      : channel === 'notification'
      ? s.notificationVolume
      : channel === 'celebration'
      ? (s.celebrationVolume ?? 0.65)
      : s.sfxVolume;
  const out = Math.max(0, Math.min(1, s.masterVolume)) * Math.max(0, Math.min(1, chVol));
  return out <= 0.01 ? 0 : out;
}

function withCtx(cb: (ctx: AudioContext) => void): boolean {
  const ctx = getCtx();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    cb(ctx);
    return true;
  } catch {
    return false;
  }
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    durationSec: number;
    delaySec?: number;
    peakGain: number;
    attackSec?: number;
  }
) {
  const t0 = ctx.currentTime + (opts.delaySec ?? 0);
  const attack = opts.attackSec ?? 0.025;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freqStart, t0);
  if (opts.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), t0 + opts.durationSec);
  }

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, opts.peakGain), t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.onended = () => {
    try {
      osc.disconnect();
      gain.disconnect();
    } catch {
      // Ignore cleanup errors
    }
  };
  osc.start(t0);
  osc.stop(t0 + opts.durationSec + 0.03);
}

/** 1. Soft, cosy low-frequency purr pulse (non-looping, ~0.85s) */
export function playPurr(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'purr', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mainGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(52, t0);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(22, t0);
    lfoGain.gain.setValueAtTime(g * 0.09, t0);

    mainGain.gain.setValueAtTime(0.0001, t0);
    mainGain.gain.linearRampToValueAtTime(g * 0.14, t0 + 0.18);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);

    lfo.connect(lfoGain);
    lfoGain.connect(mainGain.gain);
    osc.connect(mainGain);
    mainGain.connect(ctx.destination);

    osc.onended = () => {
      try {
        osc.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        mainGain.disconnect();
      } catch {
        // Ignore cleanup
      }
    };
    lfo.start(t0);
    osc.start(t0);
    lfo.stop(t0 + 0.9);
    osc.stop(t0 + 0.9);
  });
}

/** 2. Gentle short meow */
export function playMeow(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'sfx', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 540, freqEnd: 690, durationSec: 0.14, peakGain: g * 0.11, attackSec: 0.03 });
    scheduleTone(ctx, { type: 'sine', freqStart: 690, freqEnd: 460, durationSec: 0.22, delaySec: 0.11, peakGain: g * 0.09, attackSec: 0.025 });
  });
}

/** 3. Tiny playful chirp / boop reaction */
export function playChirp(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'sfx', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 680, freqEnd: 1080, durationSec: 0.11, peakGain: g * 0.1, attackSec: 0.015 });
  });
}

/** 4. Soft celestial sparkle chime when catching a star */
export function playStarChime(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'sfx', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 987.77, durationSec: 0.26, delaySec: 0, peakGain: g * 0.11 });
    scheduleTone(ctx, { type: 'triangle', freqStart: 1318.51, durationSec: 0.28, delaySec: 0.07, peakGain: g * 0.09 });
    scheduleTone(ctx, { type: 'sine', freqStart: 1975.53, durationSec: 0.34, delaySec: 0.14, peakGain: g * 0.075 });
  });
}

/** 5. Gentle soft paw tap */
export function playPawTap(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'sfx', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 180, freqEnd: 92, durationSec: 0.08, peakGain: g * 0.1, attackSec: 0.008 });
  });
}

/** 6. Quiet happy reaction */
export function playHappyReaction(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'sfx', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 659.25, freqEnd: 783.99, durationSec: 0.13, peakGain: g * 0.09 });
    scheduleTone(ctx, { type: 'sine', freqStart: 880, freqEnd: 987.77, durationSec: 0.18, delaySec: 0.09, peakGain: g * 0.08 });
  });
}

/** 7. Subtle sleepy sigh */
export function playSleepySigh(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'purr', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 360, freqEnd: 220, durationSec: 0.42, peakGain: g * 0.06, attackSec: 0.09 });
  });
}

/** 8. Soft notification entrance chime */
export function playNotificationChime(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'notification', opts);
  if (g === 0) return false;
  return playTwinkleChime(g, true);
}

/** 9. Gentle playful pounce / bounce sound */
export function playPlayfulSound(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'sfx', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'sine', freqStart: 520, freqEnd: 820, durationSec: 0.1, peakGain: g * 0.1, attackSec: 0.012 });
    scheduleTone(ctx, { type: 'triangle', freqStart: 780, freqEnd: 1120, durationSec: 0.14, delaySec: 0.075, peakGain: g * 0.085, attackSec: 0.012 });
  });
}

/** 10. Tiny celebratory fanfare for real achievements / milestones */
export function playCelebrationChime(sound?: CompanionSoundSettings, opts?: CompanionSoundContextOpts): boolean {
  const g = resolveGain(sound, 'celebration', opts);
  if (g === 0) return false;
  return withCtx((ctx) => {
    scheduleTone(ctx, { type: 'triangle', freqStart: 659.25, durationSec: 0.22, delaySec: 0, peakGain: g * 0.11 });
    scheduleTone(ctx, { type: 'sine', freqStart: 783.99, durationSec: 0.24, delaySec: 0.08, peakGain: g * 0.1 });
    scheduleTone(ctx, { type: 'sine', freqStart: 1046.5, durationSec: 0.3, delaySec: 0.16, peakGain: g * 0.1 });
    scheduleTone(ctx, { type: 'triangle', freqStart: 1318.51, durationSec: 0.38, delaySec: 0.24, peakGain: g * 0.085 });
  });
}
