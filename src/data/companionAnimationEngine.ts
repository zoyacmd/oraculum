import type { RealmId } from '../types/models';

/**
 * Curated, high-resolution canonical animation states.
 * Zero blurry 60px atlas references; zero automatic cursor-chasing states.
 */
export const COMPANION_STATES = [
  'idle',
  'blink',
  'stretch',
  'sleep',
  'wake',
  'walk',
  'notice',
  'notification_reaction',
  'pet',
  'cuddle',
  'boop',
  'play',
  'jump',
  'catch',
  'celebrate',
  'realm_activity',
  'dragged',
] as const;

export type CompanionAnimState = (typeof COMPANION_STATES)[number];

/** Only the three audited crisp HD sprite sequences (30 uniform 480x300 frames). */
export type CompanionSequenceId = 'idle_hd' | 'walk_hd' | 'sheet_hd';

export interface AnimationDefinition {
  state: CompanionAnimState;
  sequence: CompanionSequenceId;
  frameIndices: number[];
  frameDurationMs: number;
  loop: boolean;
  priority: number;
  exitTo: CompanionAnimState;
}

export const HD_SEQUENCE_FRAME_COUNTS: Record<CompanionSequenceId, number> = {
  idle_hd: 9,
  walk_hd: 12,
  sheet_hd: 9,
};

/**
 * Calm, deliberate canonical frame mappings:
 * - `idle_hd`: 0 neutral upright, 1 alert sparkle, 2 smile/blink, 3 smile tail wag,
 *   4 half-lidded sleepy, 5 soft tail curl, 6 neutral tail up, 7 perked head tilt, 8 neutral
 * - `walk_hd`: 0..11 crisp 4-legged walk cycle
 * - `sheet_hd`: 0 stretch, 1 notice, 2 pet (1 heart), 3 cuddle, 4 purr (2 hearts),
 *   5 play watch, 6 play wiggle, 7 play jump w/ star, 8 catch/celebrate holding star
 */
export const ANIMATION_DEFINITIONS: Record<CompanionAnimState, AnimationDefinition> = {
  idle: {
    state: 'idle',
    sequence: 'idle_hd',
    // Mostly calmly seated upright with occasional natural blink, tail swish, and gentle tilt
    frameIndices: [0, 0, 0, 0, 0, 0, 5, 6, 5, 0, 0, 0, 0, 2, 3, 2, 0, 0, 0, 0, 7, 0, 0, 8],
    frameDurationMs: 260,
    loop: true,
    priority: 10,
    exitTo: 'idle',
  },
  blink: {
    state: 'blink',
    sequence: 'idle_hd',
    frameIndices: [0, 2, 3, 2, 0],
    frameDurationMs: 150,
    loop: false,
    priority: 12,
    exitTo: 'idle',
  },
  stretch: {
    state: 'stretch',
    sequence: 'sheet_hd',
    frameIndices: [0, 0, 0],
    frameDurationMs: 420,
    loop: false,
    priority: 16,
    exitTo: 'idle',
  },
  sleep: {
    state: 'sleep',
    sequence: 'idle_hd',
    frameIndices: [4, 2, 3, 2],
    frameDurationMs: 900,
    loop: true,
    priority: 15,
    exitTo: 'wake',
  },
  wake: {
    state: 'wake',
    sequence: 'idle_hd',
    frameIndices: [4, 5, 0],
    frameDurationMs: 260,
    loop: false,
    priority: 18,
    exitTo: 'idle',
  },
  walk: {
    state: 'walk',
    sequence: 'walk_hd',
    frameIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    frameDurationMs: 85,
    loop: true,
    priority: 30,
    exitTo: 'idle',
  },
  notice: {
    state: 'notice',
    sequence: 'sheet_hd',
    frameIndices: [1, 1],
    frameDurationMs: 220,
    loop: false,
    priority: 45,
    exitTo: 'idle',
  },
  notification_reaction: {
    state: 'notification_reaction',
    sequence: 'idle_hd',
    frameIndices: [0, 1, 7, 1, 0],
    frameDurationMs: 190,
    loop: false,
    priority: 78,
    exitTo: 'idle',
  },
  pet: {
    state: 'pet',
    sequence: 'sheet_hd',
    frameIndices: [2, 3, 2],
    frameDurationMs: 240,
    loop: true,
    priority: 62,
    exitTo: 'idle',
  },
  cuddle: {
    state: 'cuddle',
    sequence: 'sheet_hd',
    frameIndices: [3, 4, 3, 4],
    frameDurationMs: 260,
    loop: true,
    priority: 66,
    exitTo: 'idle',
  },
  boop: {
    state: 'boop',
    sequence: 'idle_hd',
    frameIndices: [1, 2, 4, 7, 0],
    frameDurationMs: 150,
    loop: false,
    priority: 72,
    exitTo: 'idle',
  },
  play: {
    state: 'play',
    sequence: 'sheet_hd',
    frameIndices: [5, 6, 5, 6],
    frameDurationMs: 210,
    loop: true,
    priority: 58,
    exitTo: 'idle',
  },
  jump: {
    state: 'jump',
    sequence: 'sheet_hd',
    frameIndices: [7, 7],
    frameDurationMs: 260,
    loop: false,
    priority: 60,
    exitTo: 'play',
  },
  catch: {
    state: 'catch',
    sequence: 'sheet_hd',
    frameIndices: [8, 8, 8],
    frameDurationMs: 240,
    loop: false,
    priority: 68,
    exitTo: 'celebrate',
  },
  celebrate: {
    state: 'celebrate',
    sequence: 'sheet_hd',
    frameIndices: [8, 8],
    frameDurationMs: 320,
    loop: false,
    priority: 75,
    exitTo: 'idle',
  },
  realm_activity: {
    state: 'realm_activity',
    sequence: 'idle_hd',
    // Plays once (~4.5s) with crisp miniature realm prop beside the seated canonical cat, then returns to idle
    frameIndices: [0, 5, 6, 5, 2, 0, 5, 0],
    frameDurationMs: 560,
    loop: false,
    priority: 24,
    exitTo: 'idle',
  },
  dragged: {
    state: 'dragged',
    sequence: 'idle_hd',
    frameIndices: [1, 7],
    frameDurationMs: 200,
    loop: true,
    priority: 95,
    exitTo: 'idle',
  },
};

export function getFrameUrl(sequence: CompanionSequenceId, frameIndex: number): string {
  const maxIdx = (HD_SEQUENCE_FRAME_COUNTS[sequence] ?? 9) - 1;
  const safe = Math.max(0, Math.min(maxIdx, Math.floor(frameIndex)));
  return `/companion/${sequence}/frame_${String(safe).padStart(2, '0')}.png`;
}

export function getAnimationForState(
  state: CompanionAnimState,
  realm: RealmId
): AnimationDefinition {
  const base = ANIMATION_DEFINITIONS[state];
  if (state === 'realm_activity') {
    if (realm === 'sanctuary') {
      return {
        ...base,
        sequence: 'sheet_hd',
        frameIndices: [0, 0, 0, 0],
        frameDurationMs: 650,
      };
    }
    if (realm === 'guild') {
      return {
        ...base,
        sequence: 'sheet_hd',
        frameIndices: [8, 8, 8],
        frameDurationMs: 650,
      };
    }
    if (realm === 'scriptorium' || realm === 'academy' || realm === 'athenaeum') {
      return {
        ...base,
        sequence: 'idle_hd',
        frameIndices: [0, 2, 4, 2, 0, 5, 0],
        frameDurationMs: 620,
      };
    }
    return {
      ...base,
      sequence: 'idle_hd',
      frameIndices: [0, 5, 6, 5, 1, 0, 5, 0],
      frameDurationMs: 560,
    };
  }
  return base;
}

/**
 * Priority-based state machine guard preventing incompatible animations
 * from colliding (e.g. petting interrupts idle; dragging interrupts walking;
 * idle cannot interrupt cuddling or notifications).
 */
export function canInterruptState(
  current: CompanionAnimState,
  incoming: CompanionAnimState
): boolean {
  if (incoming === 'dragged') return true;
  if (current === 'dragged') return incoming === 'idle';
  if (current === incoming) return false;
  return ANIMATION_DEFINITIONS[incoming].priority >= ANIMATION_DEFINITIONS[current].priority;
}

export interface LocomotionState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
}

export interface LocomotionStepResult {
  next: LocomotionState;
  mode: 'idle' | 'walk';
  distance: number;
  arrived: boolean;
}

/**
 * Smooth, deliberate 4-legged walking physics with gentle acceleration/deceleration.
 * Used ONLY for notification walk-out / return-to-rest and deliberate Star Toy play mode.
 * Never teleports and never chases the cursor automatically.
 */
export function stepCompanionLocomotion(options: {
  state: LocomotionState;
  targetX: number;
  targetY: number;
  dtSec: number;
  stopRadiusPx?: number;
  maxSpeedPxPerSec?: number;
}): LocomotionStepResult {
  const {
    state,
    targetX,
    targetY,
    stopRadiusPx = 8,
    maxSpeedPxPerSec = 148,
  } = options;
  const dt = Math.max(0.004, Math.min(0.08, options.dtSec));

  const dx = targetX - state.x;
  const dy = targetY - state.y;
  const distance = Math.hypot(dx, dy);

  const facing: 'left' | 'right' =
    Math.abs(dx) > 4 ? (dx < 0 ? 'left' : 'right') : state.facing;

  if (distance <= stopRadiusPx) {
    return {
      next: {
        x: targetX,
        y: targetY,
        vx: 0,
        vy: 0,
        facing,
      },
      mode: 'idle',
      distance,
      arrived: true,
    };
  }

  const ramp = Math.min(1, Math.max(0.38, distance / 64));
  const targetSpeed = maxSpeedPxPerSec * ramp;
  const desiredVx = (dx / distance) * targetSpeed;
  const desiredVy = (dy / distance) * targetSpeed;
  const accelLerp = Math.min(1, dt * 6.0);

  const vx = state.vx + (desiredVx - state.vx) * accelLerp;
  const vy = state.vy + (desiredVy - state.vy) * accelLerp;

  const nextX = state.x + vx * dt;
  const nextY = state.y + vy * dt;

  // Prevent overshooting target
  const remainingAfter = Math.hypot(targetX - nextX, targetY - nextY);
  if (remainingAfter > distance && distance < 18) {
    return {
      next: { x: targetX, y: targetY, vx: 0, vy: 0, facing },
      mode: 'idle',
      distance: 0,
      arrived: true,
    };
  }

  return {
    next: {
      x: nextX,
      y: nextY,
      vx,
      vy,
      facing,
    },
    mode: 'walk',
    distance,
    arrived: false,
  };
}

/**
 * Computes a calm inward destination (~145px toward the notification display area)
 * strictly clamped inside the usable screen/work area so the cat walks out cleanly
 * for a real ORACULUM notification and returns to its exact resting position afterwards.
 */
export function computeNotificationTargetPos(options: {
  restingX: number;
  restingY: number;
  itemWidth: number;
  itemHeight: number;
  workArea: { x: number; y: number; width: number; height: number };
  offsetPx?: number;
}): { x: number; y: number } {
  const { restingX, restingY, itemWidth, itemHeight, workArea, offsetPx = 148 } = options;
  const centerX = workArea.x + workArea.width / 2;
  const isRightSide = restingX + itemWidth / 2 >= centerX;
  const rawX = isRightSide ? restingX - offsetPx : restingX + offsetPx;
  const maxX = workArea.x + Math.max(0, workArea.width - itemWidth);
  const maxY = workArea.y + Math.max(0, workArea.height - itemHeight);
  return {
    x: Math.round(Math.min(maxX, Math.max(workArea.x, rawX))),
    y: Math.round(Math.min(maxY, Math.max(workArea.y, restingY))),
  };
}

/**
 * Calm, restrained idle behaviour picker:
 * ~78% stay calmly upright seated (`idle`), ~12% subtle `blink`, ~5% rare `stretch`,
 * ~5% quiet `sleep` (only during quiet study/rest). Never wanders and never randomly
 * triggers realm activities.
 */
export function pickNextEngineIdleState(options: {
  current: CompanionAnimState;
  realm: RealmId;
  isQuietWorkSession: boolean;
  realmActivitiesEnabled: boolean;
  sleepBehaviour?: 'auto' | 'stay-awake' | 'extra-sleepy';
  roll: number;
}): CompanionAnimState {
  const { current, isQuietWorkSession, sleepBehaviour = 'auto', roll } = options;
  const r = Math.max(0, Math.min(0.9999, roll));

  if (current === 'sleep') {
    if (sleepBehaviour === 'stay-awake') return 'wake';
    return r < 0.72 ? 'sleep' : 'wake';
  }
  if (current === 'wake') {
    return 'idle';
  }

  if (isQuietWorkSession) {
    if (r < 0.70) return 'idle';
    if (r < 0.84) return 'blink';
    if (sleepBehaviour !== 'stay-awake') return 'sleep';
    return 'idle';
  }

  if (r < 0.78) return 'idle';
  if (r < 0.90) return 'blink';
  if (r < 0.95) return 'stretch';
  if (sleepBehaviour !== 'stay-awake') return 'sleep';
  return 'idle';
}
