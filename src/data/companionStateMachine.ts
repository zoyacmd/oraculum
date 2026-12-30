import type { RealmId } from '../types/models';

export const CAT_ANIMATION_STATES = [
  'idle',
  'blink',
  'curious',
  'happy',
  'surprised',
  'petting',
  'purring',
  'boop',
  'pawing',
  'following',
  'walking',
  'running',
  'jumping',
  'stretching',
  'rolling',
  'grooming',
  'playing',
  'sleeping',
  'waking',
  'hood_adjust',
] as const;

export type CatAnimationState = (typeof CAT_ANIMATION_STATES)[number];

export type HoodState = 'up';

/**
 * 1 CSS inch = 96 DIPs on Windows / Chromium.
 * 4 cm = 4 / 2.54 in ≈ 1.5748 in ≈ 151 DIPs at 1.0x scale.
 */
export const BASE_4CM_DIPS = 151;
export const MIN_SIZE_SCALE = 0.75;
export const MAX_SIZE_SCALE = 1.4;
export const EYE_TRACKING_MAX_DISTANCE_PX = 380;

export interface ScreenWorkArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RealmActivityDescriptor {
  realm: RealmId;
  label: string;
  pose: 'telescope' | 'journal' | 'calendar' | 'dumbbell' | 'study' | 'reading' | 'treasury' | 'trophy';
  defaultState: CatAnimationState;
  prefersHoodDown: boolean;
  celebrationLabel: string;
}

export const REALM_ACTIVITIES: Record<RealmId, RealmActivityDescriptor> = {
  observatory: {
    realm: 'observatory',
    label: 'Watching the stars',
    pose: 'telescope',
    defaultState: 'curious',
    prefersHoodDown: false,
    celebrationLabel: 'Stargazing milestone!',
  },
  scriptorium: {
    realm: 'scriptorium',
    label: 'Writing in a journal',
    pose: 'journal',
    defaultState: 'idle',
    prefersHoodDown: false,
    celebrationLabel: 'Journal entry saved!',
  },
  almanac: {
    realm: 'almanac',
    label: 'Checking the planner',
    pose: 'calendar',
    defaultState: 'curious',
    prefersHoodDown: false,
    celebrationLabel: 'Task completed!',
  },
  sanctuary: {
    realm: 'sanctuary',
    label: 'Training gently',
    pose: 'dumbbell',
    defaultState: 'playing',
    prefersHoodDown: false,
    celebrationLabel: 'Workout complete!',
  },
  academy: {
    realm: 'academy',
    label: 'Studying quietly',
    pose: 'study',
    defaultState: 'idle',
    prefersHoodDown: false,
    celebrationLabel: 'Study session logged!',
  },
  athenaeum: {
    realm: 'athenaeum',
    label: 'Reading on stacked books',
    pose: 'reading',
    defaultState: 'sleeping',
    prefersHoodDown: false,
    celebrationLabel: 'Pages logged!',
  },
  treasury: {
    realm: 'treasury',
    label: 'Guarding the coin pouch',
    pose: 'treasury',
    defaultState: 'curious',
    prefersHoodDown: false,
    celebrationLabel: 'Savings goal reached!',
  },
  guild: {
    realm: 'guild',
    label: 'Holding a glowing star',
    pose: 'trophy',
    defaultState: 'happy',
    prefersHoodDown: false,
    celebrationLabel: 'Achievement unlocked!',
  },
};

export function getRealmActivityDescriptor(realm: RealmId): RealmActivityDescriptor {
  return REALM_ACTIVITIES[realm] ?? REALM_ACTIVITIES.observatory;
}

export function clampSizeScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.min(MAX_SIZE_SCALE, Math.max(MIN_SIZE_SCALE, Math.round(scale * 100) / 100));
}

/**
 * Computes integer DIP dimensions for the uniform 480x300 normalized stage
 * where the cat body occupies exactly 192 / 300 = 64% of the canvas height.
 * At 100% scale, catHeightPx = 151 DIPs (~4.0 cm tall at standard Windows scaling).
 */
export const STAGE_CANVAS_WIDTH = 480;
export const STAGE_CANVAS_HEIGHT = 300;
export const STAGE_CAT_HEIGHT_RATIO = 192 / 300; // 0.64

export function computePhysicalSizePx(
  sizeScale: number,
  deviceScaleFactor = 1
): {
  catHeightPx: number;
  stageWidthPx: number;
  stageHeightPx: number;
  backingHeightPx: number;
  approxCm: number;
} {
  const safeScale = clampSizeScale(sizeScale);
  const safeDpr = Math.max(1, Number.isFinite(deviceScaleFactor) ? deviceScaleFactor : 1);
  const catHeightPx = Math.round(BASE_4CM_DIPS * safeScale);
  const stageHeightPx = Math.round(catHeightPx / STAGE_CAT_HEIGHT_RATIO);
  const stageWidthPx = Math.round(stageHeightPx * (STAGE_CANVAS_WIDTH / STAGE_CANVAS_HEIGHT));
  return {
    catHeightPx,
    stageWidthPx,
    stageHeightPx,
    backingHeightPx: Math.round(stageHeightPx * safeDpr),
    approxCm: Math.round(4 * safeScale * 10) / 10,
  };
}

/**
 * Enforces strict ORACULUM character identity: the celestial hoodie always remains UP.
 */
export function resolveHoodState(): HoodState {
  return 'up';
}

/**
 * Smooth bounded eye/head offset toward cursor.
 * Relaxes gently back to center when cursor is far away.
 */
export function computeEyeTrackingOffset(
  cursorX: number,
  cursorY: number,
  catCenterX: number,
  catCenterY: number,
  maxRadiusPx = 4.2,
  maxDistancePx = EYE_TRACKING_MAX_DISTANCE_PX
): { x: number; y: number; active: boolean; distance: number } {
  const dx = cursorX - catCenterX;
  const dy = cursorY - catCenterY;
  const distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || distance > maxDistancePx || distance < 1) {
    return { x: 0, y: 0, active: false, distance: Number.isFinite(distance) ? distance : 0 };
  }
  // Soft cubic-like falloff near edge of awareness range
  const proximity = 1 - Math.max(0, (distance - 60) / (maxDistancePx - 60));
  const norm = Math.min(1, distance / 120) * Math.max(0.25, proximity);
  const ux = dx / distance;
  const uy = dy / distance;
  return {
    x: Math.round(ux * maxRadiusPx * norm * 100) / 100,
    y: Math.round(uy * maxRadiusPx * norm * 100) / 100,
    active: true,
    distance: Math.round(distance),
  };
}

/**
 * Continuous petting accumulator: stroking the head builds gentle energy from
 * petting -> purring without restarting animation on every pointermove event.
 */
export function advancePettingProgress(
  prevEnergy: number,
  deltaMs: number,
  isStrokingHead: boolean
): { energy: number; state: 'idle' | 'petting' | 'purring' } {
  const clampedDelta = Math.max(0, Math.min(500, deltaMs));
  const safePrev = Math.max(0, Math.min(1, prevEnergy));
  const energy = isStrokingHead
    ? Math.min(1, safePrev + clampedDelta / 1200)
    : Math.max(0, safePrev - clampedDelta / 1600);

  if (energy >= 0.65) return { energy, state: 'purring' };
  if (energy > 0.1) return { energy, state: 'petting' };
  return { energy, state: 'idle' };
}

/**
 * Multi-monitor safe clamping: keeps the companion inside the nearest
 * usable display workArea even after resolution changes or monitor unplugging.
 */
export function clampWindowToWorkArea(
  x: number,
  y: number,
  width: number,
  height: number,
  workAreas: ScreenWorkArea[]
): { x: number; y: number } {
  if (workAreas.length === 0) return { x: Math.round(x), y: Math.round(y) };

  const cx = x + width / 2;
  const cy = y + height / 2;

  // Choose the display containing the center, or nearest display center
  let best = workAreas[0];
  let bestDist = Infinity;
  for (const area of workAreas) {
    const inside =
      cx >= area.x &&
      cx <= area.x + area.width &&
      cy >= area.y &&
      cy <= area.y + area.height;
    if (inside) {
      best = area;
      break;
    }
    const acx = area.x + area.width / 2;
    const acy = area.y + area.height / 2;
    const d = Math.hypot(cx - acx, cy - acy);
    if (d < bestDist) {
      bestDist = d;
      best = area;
    }
  }

  const maxX = best.x + Math.max(0, best.width - width);
  const maxY = best.y + Math.max(0, best.height - height);
  return {
    x: Math.round(Math.min(maxX, Math.max(best.x, x))),
    y: Math.round(Math.min(maxY, Math.max(best.y, y))),
  };
}

/**
 * Picks a calm, varied idle animation using deterministic roll [0, 1).
 * Spends most time calmly sitting/resting, and stays especially quiet when studying/writing.
 */
export function pickNextIdleState(
  currentState: CatAnimationState,
  isQuietWorkSession: boolean,
  allowWandering: boolean,
  roll: number
): CatAnimationState {
  const r = Math.min(0.9999, Math.max(0, roll));

  if (currentState === 'sleeping') {
    if (r < 0.72) return 'sleeping';
    return 'waking';
  }
  if (currentState === 'waking') {
    return r < 0.5 ? 'stretching' : 'idle';
  }

  if (isQuietWorkSession) {
    if (r < 0.45) return 'idle';
    if (r < 0.65) return 'blink';
    if (r < 0.85) return 'sleeping';
    return 'curious';
  }

  if (r < 0.30) return 'idle';
  if (r < 0.44) return 'blink';
  if (r < 0.54) return 'curious';
  if (r < 0.63) return 'grooming';
  if (r < 0.71) return 'stretching';
  if (r < 0.78) return 'hood_adjust';
  if (r < 0.86) return 'sleeping';
  if (allowWandering) {
    if (r < 0.93) return 'walking';
    return 'rolling';
  }
  return 'happy';
}
