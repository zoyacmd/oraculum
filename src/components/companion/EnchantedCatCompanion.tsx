import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Clock,
  Droplets,
  ExternalLink,
  EyeOff,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { getRealmByRoute } from '../../config/realms';
import { useApp } from '../../context/AppContext';
import { useStudyTimer } from '../../context/StudyTimerContext';
import { useToast } from '../../context/ToastContext';
import {
  canInterruptState,
  computeNotificationTargetPos,
  pickNextEngineIdleState,
  stepCompanionLocomotion,
  type CompanionAnimState,
  type LocomotionState,
} from '../../data/companionAnimationEngine';
import {
  broadcastCompanionCommand,
  isDesktopShell,
  subscribeCompanionEvents,
  type DesktopCursorPayload,
} from '../../data/companionBridge';
import {
  selectNextCatReminder,
  type CatReminderCandidate,
  type CatReminderCategory,
} from '../../data/companionRules';
import {
  ensureCompanionAudioUnlock,
  markCompanionAudioGesture,
  playCelebrationChime,
  playChirp,
  playHappyReaction,
  playMeow,
  playNotificationChime,
  playPawTap,
  playPlayfulSound,
  playPurr,
  playSleepySigh,
  playStarChime,
} from '../../data/companionSounds';
import {
  advancePettingProgress,
  computePhysicalSizePx,
  getRealmActivityDescriptor,
} from '../../data/companionStateMachine';
import { db } from '../../data/db';
import { almanacRepository } from '../../data/repositories/almanacRepository';
import { hydrationRepository } from '../../data/repositories/hydrationRepository';
import { stepsRepository } from '../../data/repositories/stepsRepository';
import { treasuryRepository } from '../../data/repositories/treasuryRepository';
import { buildDefaultCompanionPreferences } from '../../data/seed';
import {
  computeDailyBudgetSummary,
  computeSavingsSummary,
  getLocalDateKey,
  getMonthKey,
} from '../../data/treasuryCalculations';
import type {
  AppNotification,
  CompanionDefaultPosition,
  CompanionPreferences,
  RealmId,
} from '../../types/models';
import { CompanionSpriteStage } from './CompanionSpriteStage';

const CAT_SNOOZE_KEY = 'oraculum_cat_suppressed_v1';
const CAT_POS_KEY = 'oraculum_companion_xy_v1';

type TripPhase = 'resting' | 'walking_to_notif' | 'showing_notif' | 'returning_home' | 'playing';

interface SuppressedMap {
  [key: string]: number;
}

function readSuppressedMap(): SuppressedMap {
  try {
    const raw = localStorage.getItem(CAT_SNOOZE_KEY);
    return raw ? (JSON.parse(raw) as SuppressedMap) : {};
  } catch {
    return {};
  }
}

function writeSuppressedKey(key: string, ttlMs: number) {
  try {
    const now = Date.now();
    const prev = readSuppressedMap();
    const cleaned: SuppressedMap = {};
    for (const [k, exp] of Object.entries(prev)) {
      if (exp > now) cleaned[k] = exp;
    }
    cleaned[key] = now + ttlMs;
    localStorage.setItem(CAT_SNOOZE_KEY, JSON.stringify(cleaned));
  } catch {
    // Ignore storage errors
  }
}

function computeCornerXY(
  corner: CompanionDefaultPosition,
  stageW: number,
  stageH: number
): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 20, y: 20 };
  const marginX = Math.round(stageW * 0.22); // allows transparent side margin to hug corner cleanly
  const bottomPad = 62;
  switch (corner) {
    case 'bottom-left':
      return { x: Math.max(8, -marginX + 16), y: Math.max(8, window.innerHeight - stageH - bottomPad) };
    case 'top-left':
      return { x: Math.max(8, -marginX + 16), y: 56 };
    case 'top-right':
      return { x: Math.max(8, window.innerWidth - stageW + marginX - 16), y: 56 };
    case 'bottom-right':
    default:
      return {
        x: Math.max(8, window.innerWidth - stageW + marginX - 16),
        y: Math.max(8, window.innerHeight - stageH - bottomPad),
      };
  }
}

function readSavedXY(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem(CAT_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { x: number; y: number };
    if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
      return { x: Math.round(parsed.x), y: Math.round(parsed.y) };
    }
    return null;
  } catch {
    return null;
  }
}

function saveXY(x: number, y: number) {
  try {
    localStorage.setItem(CAT_POS_KEY, JSON.stringify({ x: Math.round(x), y: Math.round(y) }));
  } catch {
    // Ignore
  }
}

function getFrequencyIntervalMs(freq?: 'minimal' | 'balanced' | 'frequent'): number {
  if (freq === 'minimal') return 45 * 60 * 1000;
  if (freq === 'frequent') return 6 * 60 * 1000;
  return 18 * 60 * 1000;
}

function mapToAppNotifCategory(cat: CatReminderCategory): AppNotification['category'] {
  switch (cat) {
    case 'event':
    case 'overdue_task':
    case 'task':
      return 'almanac';
    case 'habit':
      return 'habit';
    case 'study':
    case 'break':
      return 'academy';
    case 'reading':
      return 'athenaeum';
    case 'hydration':
    case 'steps':
    case 'workout':
      return 'sanctuary';
    case 'finance':
      return 'treasury';
    default:
      return 'cat';
  }
}

export function EnchantedCatCompanion({
  summonSignal = 0,
  onOpenNotifications,
  standaloneWindow = false,
}: {
  summonSignal?: number;
  onOpenNotifications: () => void;
  standaloneWindow?: boolean;
}) {
  const {
    settings,
    notifications,
    updateSettings,
    markNotificationRead,
    dismissNotification,
    snoozeNotification,
    refreshProfile,
  } = useApp();
  const { running: studyTimerRunning, timerMode, getElapsedMinutesForSave } = useStudyTimer();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const defaults = useMemo(() => buildDefaultCompanionPreferences(), []);
  const prefs: CompanionPreferences = useMemo(
    () => ({
      ...defaults,
      ...(settings?.companion ?? {}),
      sound: { ...defaults.sound, ...(settings?.companion?.sound ?? {}) },
      desktop: { ...defaults.desktop, ...(settings?.companion?.desktop ?? {}) },
    }),
    [defaults, settings?.companion]
  );

  const isVisible = (settings?.notifications.catCompanionEnabled ?? true) && prefs.visible;
  const reducedMotion = Boolean(settings?.reducedMotion);

  const [dpr, setDpr] = useState<number>(() =>
    typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  );
  useEffect(() => {
    const onResize = () => setDpr(window.devicePixelRatio || 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const dims = useMemo(() => computePhysicalSizePx(prefs.sizeScale, dpr), [prefs.sizeScale, dpr]);
  const catPx = dims.catHeightPx;
  const stageW = dims.stageWidthPx;
  const stageH = dims.stageHeightPx;

  const localRealm = (getRealmByRoute(location.pathname)?.id ?? 'observatory') as RealmId;
  const [bridgedRealm, setBridgedRealm] = useState<RealmId | null>(null);
  const [bridgedQuietWork, setBridgedQuietWork] = useState<boolean>(false);
  const activeRealm = standaloneWindow ? bridgedRealm ?? 'observatory' : localRealm;
  const isQuietWorkSession = standaloneWindow
    ? bridgedQuietWork
    : (studyTimerRunning && timerMode !== 'break') || location.pathname.startsWith('/scriptorium');

  // Calm upright seated default state (hood ALWAYS UP)
  const [animState, setAnimState] = useState<CompanionAnimState>('idle');
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [showControls, setShowControls] = useState(false);
  const [sparkleBurstKey, setSparkleBurstKey] = useState(0);
  const [statusWhisper, setStatusWhisper] = useState<string | null>(null);

  // Deliberate-only Star Toy play mode
  const [starActive, setStarActive] = useState(false);
  const [starScreenPos, setStarScreenPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Web viewport position & exact resting position
  const initialPos = useMemo(
    () => readSavedXY() ?? computeCornerXY(prefs.defaultPosition ?? 'bottom-right', stageW, stageH),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [pos, setPos] = useState<{ x: number; y: number }>(initialPos);
  const [isDragging, setIsDragging] = useState(false);

  // Notification delivery bubble
  const [activeReminder, setActiveReminder] = useState<CatReminderCandidate | null>(null);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [bubbleHovered, setBubbleHovered] = useState(false);

  // Refs
  const catWrapRef = useRef<HTMLDivElement | null>(null);
  const animStateRef = useRef<CompanionAnimState>(animState);
  animStateRef.current = animState;
  const posRef = useRef(pos);
  posRef.current = pos;
  const restingPosRef = useRef<{ x: number; y: number }>(initialPos);
  const tripPhaseRef = useRef<TripPhase>('resting');
  const locRef = useRef<LocomotionState>({
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    facing: 'right',
  });
  const targetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: pos.x,
    y: pos.y,
    active: false,
  });
  const pendingReminderRef = useRef<CatReminderCandidate | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameMsRef = useRef(0);
  const petEnergyRef = useRef(0);
  const lastPetTickRef = useRef(0);
  const lastPetSoundRef = useRef(0);
  const petLeaveTimerRef = useRef<number | null>(null);
  const prevStudyRunningRef = useRef(studyTimerRunning);
  const lastRealmActivityMsRef = useRef(0);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    screenX: number;
    screenY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const pageVisibleRef = useRef(true);
  const ignoreMouseRef = useRef(true);
  const starActiveRef = useRef(false);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  starActiveRef.current = starActive;
  const realmRef = useRef(activeRealm);
  realmRef.current = activeRealm;
  const isDraggingRef = useRef(isDragging);
  isDraggingRef.current = isDragging;
  const bubbleVisibleRef = useRef(bubbleVisible);
  bubbleVisibleRef.current = bubbleVisible;

  const soundOpts = useMemo(
    () => ({
      isQuietWorkSession,
      notifPrefs: settings?.notifications,
    }),
    [isQuietWorkSession, settings?.notifications]
  );

  useEffect(() => {
    ensureCompanionAudioUnlock();
  }, []);

  // Initialize exact resting position from Electron main process when standalone
  useEffect(() => {
    if (!standaloneWindow || !window.oraculumDesktop) return;
    void window.oraculumDesktop.getWorkArea().then((info) => {
      restingPosRef.current = { x: Math.round(info.restingX), y: Math.round(info.restingY) };
      posRef.current = { x: Math.round(info.restingX), y: Math.round(info.restingY) };
      locRef.current.x = restingPosRef.current.x;
      locRef.current.y = restingPosRef.current.y;
    }).catch(() => {});
  }, [standaloneWindow]);

  useEffect(() => {
    const onVis = () => {
      pageVisibleRef.current = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Keep web position clamped inside viewport on window resize
  useEffect(() => {
    if (standaloneWindow) return;
    const onResize = () => {
      const maxX = Math.max(8, window.innerWidth - stageW - 8);
      const maxY = Math.max(8, window.innerHeight - stageH - 8);
      const next = {
        x: Math.round(Math.min(maxX, Math.max(8, posRef.current.x))),
        y: Math.round(Math.min(maxY, Math.max(8, posRef.current.y))),
      };
      locRef.current.x = next.x;
      locRef.current.y = next.y;
      restingPosRef.current = next;
      posRef.current = next;
      setPos(next);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [stageW, stageH, standaloneWindow]);

  const flashWhisper = useCallback((text: string, ms = 2000) => {
    setStatusWhisper(text);
    window.setTimeout(() => {
      setStatusWhisper((curr) => (curr === text ? null : curr));
    }, ms);
  }, []);

  const triggerSparkles = useCallback(() => {
    setSparkleBurstKey((k) => k + 1);
  }, []);

  const requestState = useCallback(
    (incoming: CompanionAnimState, force = false): boolean => {
      if (force || canInterruptState(animStateRef.current, incoming)) {
        animStateRef.current = incoming;
        setAnimState(incoming);
        return true;
      }
      return false;
    },
    []
  );

  const stopLocomotionLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameMsRef.current = 0;
  }, []);

  const startLocomotionLoop = useCallback(() => {
    if (rafRef.current !== null || reducedMotion) return;

    const tick = (nowMs: number) => {
      rafRef.current = null;
      if (!pageVisibleRef.current || isDraggingRef.current || !targetRef.current.active) {
        lastFrameMsRef.current = 0;
        return;
      }

      const dtSec = lastFrameMsRef.current ? (nowMs - lastFrameMsRef.current) / 1000 : 0.016;
      lastFrameMsRef.current = nowMs;

      const phase = tripPhaseRef.current;
      const step = stepCompanionLocomotion({
        state: locRef.current,
        targetX: targetRef.current.x,
        targetY: targetRef.current.y,
        dtSec,
        stopRadiusPx: phase === 'playing' ? 42 : 6,
        maxSpeedPxPerSec: phase === 'playing' ? 165 : 148,
      });

      locRef.current = step.next;
      setFacing(step.next.facing);

      if (standaloneWindow && window.oraculumDesktop) {
        const dx = Math.round(step.next.x - posRef.current.x);
        const dy = Math.round(step.next.y - posRef.current.y);
        if (dx !== 0 || dy !== 0) {
          posRef.current = { x: posRef.current.x + dx, y: posRef.current.y + dy };
          // Temporary movement NEVER overwrites saved resting position!
          window.oraculumDesktop.moveWindowBy(dx, dy, false);
        }
      } else {
        const maxX = Math.max(8, window.innerWidth - stageW - 8);
        const maxY = Math.max(8, window.innerHeight - stageH - 8);
        const clampedX = Math.round(Math.min(maxX, Math.max(8, step.next.x)));
        const clampedY = Math.round(Math.min(maxY, Math.max(8, step.next.y)));
        locRef.current.x = clampedX;
        locRef.current.y = clampedY;
        posRef.current = { x: clampedX, y: clampedY };
        setPos({ x: clampedX, y: clampedY });
      }

      // Star Toy caught!
      if (phase === 'playing' && starActiveRef.current && step.arrived) {
        starActiveRef.current = false;
        setStarActive(false);
        targetRef.current.active = false;
        triggerSparkles();
        requestState('catch', true);
        flashWhisper('Caught it! ✦', 1800);
        playStarChime(prefsRef.current.sound, soundOpts);
        return;
      }

      // Arrived at notification display spot!
      if (phase === 'walking_to_notif' && step.arrived) {
        targetRef.current.active = false;
        tripPhaseRef.current = 'showing_notif';
        setFacing('right');
        locRef.current.facing = 'right';
        const rem = pendingReminderRef.current;
        pendingReminderRef.current = null;
        if (rem) {
          setActiveReminder(rem);
          setBubbleVisible(true);
          triggerSparkles();
          requestState('notification_reaction', true);
        } else {
          requestState('idle', true);
        }
        return;
      }

      // Arrived back at EXACT saved resting position!
      if (phase === 'returning_home' && step.arrived) {
        targetRef.current.active = false;
        const rx = Math.round(restingPosRef.current.x);
        const ry = Math.round(restingPosRef.current.y);
        locRef.current = { x: rx, y: ry, vx: 0, vy: 0, facing: 'right' };
        posRef.current = { x: rx, y: ry };
        setFacing('right');
        if (standaloneWindow && window.oraculumDesktop) {
          void window.oraculumDesktop.setWindowPosition(rx, ry, false);
        } else {
          setPos({ x: rx, y: ry });
        }
        tripPhaseRef.current = 'resting';
        requestState('idle', true);
        return;
      }

      // Real 4-legged walk cycle while moving
      if (phase === 'playing') {
        requestState(step.distance > 120 ? 'walk' : 'play', false);
      } else {
        requestState('walk', true);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [flashWhisper, reducedMotion, requestState, soundOpts, stageH, stageW, standaloneWindow, triggerSparkles]);

  useEffect(() => {
    return () => {
      stopLocomotionLoop();
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (petLeaveTimerRef.current !== null) window.clearTimeout(petLeaveTimerRef.current);
    };
  }, [stopLocomotionLoop]);

  // Smoothly walk back to the exact saved resting position
  const returnToRestingPosition = useCallback(() => {
    const rx = Math.round(restingPosRef.current.x);
    const ry = Math.round(restingPosRef.current.y);
    const dist = Math.hypot(rx - posRef.current.x, ry - posRef.current.y);
    if (dist <= 6 || reducedMotion) {
      locRef.current = { x: rx, y: ry, vx: 0, vy: 0, facing: 'right' };
      posRef.current = { x: rx, y: ry };
      setFacing('right');
      if (standaloneWindow && window.oraculumDesktop) {
        void window.oraculumDesktop.setWindowPosition(rx, ry, false);
      } else {
        setPos({ x: rx, y: ry });
      }
      tripPhaseRef.current = 'resting';
      targetRef.current.active = false;
      requestState('idle', true);
      return;
    }

    tripPhaseRef.current = 'returning_home';
    targetRef.current = { x: rx, y: ry, active: true };
    requestState('walk', true);
    startLocomotionLoop();
  }, [reducedMotion, requestState, standaloneWindow, startLocomotionLoop]);

  // Walk out smoothly toward notification display area, then show bubble
  const beginNotificationTrip = useCallback(
    async (reminder: CatReminderCandidate) => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }

      playNotificationChime(prefsRef.current.sound, soundOpts);

      if (reducedMotion || isDraggingRef.current) {
        tripPhaseRef.current = 'showing_notif';
        setActiveReminder(reminder);
        setBubbleVisible(true);
        triggerSparkles();
        requestState('notification_reaction', true);
        return;
      }

      // If already showing a notification, update bubble cleanly in place
      if (tripPhaseRef.current === 'showing_notif') {
        setActiveReminder(reminder);
        setBubbleVisible(true);
        triggerSparkles();
        requestState('notification_reaction', true);
        return;
      }

      // Capture exact resting position before leaving
      let workArea = {
        x: 0,
        y: 0,
        width: typeof window !== 'undefined' ? window.innerWidth : 1280,
        height: typeof window !== 'undefined' ? window.innerHeight : 720,
      };
      let itemW = stageW;
      let itemH = stageH;

      if (standaloneWindow && window.oraculumDesktop) {
        try {
          const [info, bounds] = await Promise.all([
            window.oraculumDesktop.getWorkArea(),
            window.oraculumDesktop.getWindowBounds(),
          ]);
          workArea = info.workArea;
          itemW = bounds.width;
          itemH = bounds.height;
          if (tripPhaseRef.current === 'resting') {
            restingPosRef.current = { x: Math.round(info.restingX), y: Math.round(info.restingY) };
            posRef.current = { x: Math.round(bounds.x), y: Math.round(bounds.y) };
            locRef.current.x = bounds.x;
            locRef.current.y = bounds.y;
          }
        } catch {
          // Fallback to local dims
        }
      } else if (tripPhaseRef.current === 'resting') {
        restingPosRef.current = { x: Math.round(posRef.current.x), y: Math.round(posRef.current.y) };
      }

      pendingReminderRef.current = reminder;
      setBubbleVisible(false);
      // 1. Notice & perk ears briefly before walking out
      requestState('notice', true);
      noticeTimerRef.current = window.setTimeout(() => {
        noticeTimerRef.current = null;
        if (isDraggingRef.current) return;
        const target = computeNotificationTargetPos({
          restingX: restingPosRef.current.x,
          restingY: restingPosRef.current.y,
          itemWidth: itemW,
          itemHeight: itemH,
          workArea,
          offsetPx: 148,
        });
        const dist = Math.hypot(target.x - posRef.current.x, target.y - posRef.current.y);
        if (dist <= 10) {
          tripPhaseRef.current = 'showing_notif';
          setActiveReminder(reminder);
          setBubbleVisible(true);
          triggerSparkles();
          requestState('notification_reaction', true);
          return;
        }
        tripPhaseRef.current = 'walking_to_notif';
        targetRef.current = { x: target.x, y: target.y, active: true };
        requestState('walk', true);
        startLocomotionLoop();
      }, 420);
    },
    [reducedMotion, requestState, soundOpts, stageH, stageW, standaloneWindow, startLocomotionLoop, triggerSparkles]
  );

  const handleSequenceComplete = useCallback(
    (completed: CompanionAnimState) => {
      if (completed === 'catch') {
        requestState('celebrate', true);
      } else if (completed === 'celebrate') {
        if (tripPhaseRef.current === 'playing') {
          returnToRestingPosition();
        } else {
          requestState('idle', true);
        }
      } else if (completed === 'notification_reaction') {
        requestState('idle', true);
      } else if (
        completed === 'boop' ||
        completed === 'blink' ||
        completed === 'stretch' ||
        completed === 'wake' ||
        completed === 'realm_activity' ||
        completed === 'notice'
      ) {
        requestState('idle', true);
      } else if (completed === 'jump') {
        requestState(starActiveRef.current ? 'play' : 'idle', true);
      }
    },
    [requestState, returnToRestingPosition]
  );

  const setDesktopIgnore = useCallback(
    (ignore: boolean) => {
      if (!standaloneWindow || !window.oraculumDesktop) return;
      if (ignoreMouseRef.current === ignore) return;
      ignoreMouseRef.current = ignore;
      window.oraculumDesktop.setIgnoreMouseEvents(ignore, true);
    },
    [standaloneWindow]
  );

  useEffect(() => {
    if (standaloneWindow && window.oraculumDesktop) {
      window.oraculumDesktop.setIgnoreMouseEvents(true, true);
      window.oraculumDesktop.setWindowSizeScale(prefs.sizeScale);
      window.oraculumDesktop.setAlwaysOnTop(prefs.alwaysOnTop);
    }
  }, [standaloneWindow, prefs.sizeScale, prefs.alwaysOnTop]);

  // Deliberate-only Star Toy play launcher
  const launchStarToy = useCallback(() => {
    if (bubbleVisibleRef.current) return;
    if (tripPhaseRef.current === 'resting') {
      restingPosRef.current = { x: Math.round(posRef.current.x), y: Math.round(posRef.current.y) };
    }
    const cx = posRef.current.x + stageW / 2;
    const cy = posRef.current.y + stageH / 2;
    const rawStarX =
      cx > (typeof window !== 'undefined' ? window.innerWidth * 0.5 : 400) ? cx - 140 : cx + 140;
    const rawStarY = Math.max(90, cy - 45);
    const localStarX = standaloneWindow
      ? Math.max(40, Math.min(catPx * 2.1, catPx * 0.9))
      : Math.max(60, Math.min(window.innerWidth - 60, rawStarX));
    const localStarY = standaloneWindow
      ? Math.max(40, Math.min(catPx * 0.95, 72))
      : Math.max(80, Math.min(window.innerHeight - 100, rawStarY));

    setStarScreenPos({ x: localStarX, y: localStarY });
    starActiveRef.current = true;
    setStarActive(true);
    tripPhaseRef.current = 'playing';
    requestState('play', true);
    flashWhisper('Catch the star!', 2000);
    playPlayfulSound(prefsRef.current.sound, soundOpts);

    if (!standaloneWindow) {
      targetRef.current = {
        x: Math.max(8, Math.min(window.innerWidth - stageW - 8, localStarX - stageW / 2)),
        y: Math.max(8, Math.min(window.innerHeight - stageH - 8, localStarY - stageH / 2)),
        active: true,
      };
      startLocomotionLoop();
    }
  }, [catPx, flashWhisper, requestState, soundOpts, stageH, stageW, standaloneWindow, startLocomotionLoop]);

  const stopStarToy = useCallback(() => {
    starActiveRef.current = false;
    setStarActive(false);
    targetRef.current.active = false;
    returnToRestingPosition();
  }, [returnToRestingPosition]);

  // Brief subtle realm activity helper (with gentle cooldown so rapid tab switching doesn't spam)
  const triggerSubtleRealmActivity = useCallback(
    (realm: RealmId, whisper?: string) => {
      if (!prefsRef.current.realmActivitiesEnabled) return;
      if (isDraggingRef.current || starActiveRef.current || bubbleVisibleRef.current) return;
      if (tripPhaseRef.current !== 'resting') return;
      const now = Date.now();
      if (now - lastRealmActivityMsRef.current < 12_000) return;
      lastRealmActivityMsRef.current = now;
      const desc = getRealmActivityDescriptor(realm);
      requestState('realm_activity', true);
      if (whisper !== undefined) flashWhisper(whisper, 2000);
      else flashWhisper(desc.label, 2000);
    },
    [flashWhisper, requestState]
  );

  // Subtle one-shot reaction when an Academy study session starts
  useEffect(() => {
    const prev = prevStudyRunningRef.current;
    prevStudyRunningRef.current = studyTimerRunning;
    if (!prev && studyTimerRunning && timerMode !== 'break') {
      triggerSubtleRealmActivity('academy', 'Studying quietly…');
    }
  }, [studyTimerRunning, timerMode, triggerSubtleRealmActivity]);

  // Subtle one-shot reaction when user switches realms (never fires on initial mount)
  const prevRealmRef = useRef<RealmId>(activeRealm);
  useEffect(() => {
    if (prevRealmRef.current === activeRealm) return;
    prevRealmRef.current = activeRealm;
    triggerSubtleRealmActivity(activeRealm);
  }, [activeRealm, triggerSubtleRealmActivity]);

  // Listen to bridge events (realm switches, real celebrations, tray/settings commands)
  useEffect(() => {
    const unsub = subscribeCompanionEvents((msg) => {
      if (msg.type === 'realm') {
        setBridgedRealm(msg.realm);
        setBridgedQuietWork(msg.isQuietWorkSession);
      } else if (msg.type === 'celebrate') {
        if (tripPhaseRef.current === 'resting' && !starActiveRef.current) {
          triggerSparkles();
          requestState('celebrate', true);
          flashWhisper(msg.label ?? 'Well done!', 2400);
          if (msg.kind === 'level-up' || msg.kind === 'achievement-unlocked') {
            playCelebrationChime(prefsRef.current.sound, soundOpts);
          } else {
            playHappyReaction(prefsRef.current.sound, soundOpts);
          }
        }
      } else if (msg.type === 'command') {
        if (msg.command === 'summon-star') {
          launchStarToy();
        } else if (msg.command === 'reset-position') {
          const next = computeCornerXY(prefsRef.current.defaultPosition ?? 'bottom-right', stageW, stageH);
          restingPosRef.current = next;
          locRef.current = { x: next.x, y: next.y, vx: 0, vy: 0, facing: 'right' };
          posRef.current = next;
          tripPhaseRef.current = 'resting';
          targetRef.current.active = false;
          setFacing('right');
          setPos(next);
          saveXY(next.x, next.y);
          if (window.oraculumDesktop) {
            void window.oraculumDesktop.resetPosition(prefsRef.current.defaultPosition ?? 'bottom-right').then((p) => {
              if (p) {
                restingPosRef.current = { x: Math.round(p.x), y: Math.round(p.y) };
                posRef.current = restingPosRef.current;
              }
            });
          }
        } else if (msg.command === 'toggle-visible' && settings) {
          const nextVis = !isVisible;
          void updateSettings({
            companion: { ...prefsRef.current, visible: nextVis },
            notifications: { ...settings.notifications, catCompanionEnabled: nextVis },
          });
        }
      }
    });
    return unsub;
  }, [flashWhisper, isVisible, launchStarToy, requestState, settings, soundOpts, stageH, stageW, triggerSparkles, updateSettings]);

  // Electron tray commands
  useEffect(() => {
    if (!standaloneWindow || !window.oraculumDesktop) return;
    return window.oraculumDesktop.onTrayCommand((cmd) => {
      broadcastCompanionCommand(cmd);
    });
  }, [standaloneWindow]);

  // Keyboard shortcut Alt + Shift + C toggles visibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        if (!settings) return;
        const nextVis = !isVisible;
        void updateSettings({
          companion: { ...prefsRef.current, visible: nextVis },
          notifications: { ...settings.notifications, catCompanionEnabled: nextVis },
        });
        if (window.oraculumDesktop) window.oraculumDesktop.setVisible(nextVis);
        showToast(
          nextVis
            ? 'ORACULUM companion summoned.'
            : 'ORACULUM companion hidden (Alt+Shift+C to show).',
          'info'
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVisible, settings, showToast, updateSettings]);

  // Passive click-through hit-testing & deliberate Star Toy tracking ONLY.
  // ZERO automatic cursor following, ZERO facing flips, ZERO wandering!
  const handleCursorPoint = useCallback(
    (globalX: number, globalY: number, localX: number, localY: number) => {
      if (!isVisible || !pageVisibleRef.current || isDraggingRef.current) return;
      const el = catWrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();

      // Star Toy Play Mode ONLY (when explicitly launched by user)
      if (starActiveRef.current && prefsRef.current.starChasingEnabled) {
        if (standaloneWindow) {
          const clampedX = Math.max(24, Math.min(window.innerWidth - 24, localX));
          const clampedY = Math.max(24, Math.min(window.innerHeight - 24, localY));
          setStarScreenPos({ x: clampedX, y: clampedY });
        } else {
          setStarScreenPos({ x: localX, y: localY });
          targetRef.current = {
            x: globalX - stageW / 2,
            y: globalY - stageH / 2,
            active: true,
          };
          startLocomotionLoop();
        }
      }

      // Adaptive click-through hit testing in Electron transparent window (central cat body ONLY!)
      if (standaloneWindow) {
        const catCx = rect.left + rect.width / 2;
        const bodyHalfW = Math.round(catPx * 0.56);
        const bodyTop = rect.bottom - Math.round(catPx * 1.15);
        const onCat =
          localX >= catCx - bodyHalfW - 14 &&
          localX <= catCx + bodyHalfW + 14 &&
          localY >= bodyTop - 16 &&
          localY <= rect.bottom + 8;
        setDesktopIgnore(!(onCat || bubbleVisibleRef.current || showControls || starActiveRef.current));
      }
    },
    [catPx, isVisible, setDesktopIgnore, showControls, stageH, stageW, standaloneWindow, startLocomotionLoop]
  );

  useEffect(() => {
    if (!isVisible) return;
    if (standaloneWindow && window.oraculumDesktop) {
      return window.oraculumDesktop.onCursorUpdate((p: DesktopCursorPayload) => {
        posRef.current = { x: p.windowX, y: p.windowY };
        locRef.current.x = p.windowX;
        locRef.current.y = p.windowY;
        handleCursorPoint(p.screenX, p.screenY, p.screenX - p.windowX, p.screenY - p.windowY);
      });
    }
    let lastSend = 0;
    const onMove = (e: PointerEvent) => {
      if (!starActiveRef.current) return;
      const now = Date.now();
      if (now - lastSend < 28) return;
      lastSend = now;
      handleCursorPoint(e.clientX, e.clientY, e.clientX, e.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [handleCursorPoint, isVisible, standaloneWindow]);

  // Calm restrained idle scheduler (every 38s, stays calmly seated upright ~78% of the time)
  useEffect(() => {
    if (!isVisible || reducedMotion) return;
    const id = window.setInterval(() => {
      if (
        !pageVisibleRef.current ||
        isDraggingRef.current ||
        starActiveRef.current ||
        bubbleVisibleRef.current ||
        tripPhaseRef.current !== 'resting' ||
        targetRef.current.active
      ) {
        return;
      }
      if (['pet', 'cuddle', 'boop', 'celebrate', 'catch', 'notification_reaction', 'realm_activity'].includes(animStateRef.current)) {
        return;
      }

      if (petEnergyRef.current > 0) {
        petEnergyRef.current = advancePettingProgress(petEnergyRef.current, 1800, false).energy;
      }

      const next = pickNextEngineIdleState({
        current: animStateRef.current,
        realm: realmRef.current,
        isQuietWorkSession,
        realmActivitiesEnabled: false, // never trigger realm activities randomly
        sleepBehaviour: 'auto',
        roll: Math.random(),
      });
      if (next === 'sleep' && animStateRef.current !== 'sleep') {
        playSleepySigh(prefsRef.current.sound, soundOpts);
      }
      if (next !== animStateRef.current) {
        requestState(next, true);
      }
    }, 38_000);
    return () => window.clearInterval(id);
  }, [isQuietWorkSession, isVisible, reducedMotion, requestState, soundOpts]);

  // Deliberate head petting -> cuddling / soft purring -> calm upright idle
  const handleHeadPointerMove = useCallback(() => {
    if (!prefsRef.current.pettingEnabled || isDraggingRef.current) return;
    if (petLeaveTimerRef.current !== null) {
      window.clearTimeout(petLeaveTimerRef.current);
      petLeaveTimerRef.current = null;
    }
    markCompanionAudioGesture();
    const now = Date.now();
    const delta = lastPetTickRef.current ? now - lastPetTickRef.current : 120;
    lastPetTickRef.current = now;

    const next = advancePettingProgress(petEnergyRef.current, delta, true);
    petEnergyRef.current = next.energy;
    requestState(next.state === 'purring' ? 'cuddle' : 'pet', true);

    if (next.state === 'purring' && now - lastPetSoundRef.current > 2400) {
      lastPetSoundRef.current = now;
      playPurr(prefsRef.current.sound, soundOpts);
    }
  }, [requestState, soundOpts]);

  const handleHeadPointerLeave = useCallback(() => {
    lastPetTickRef.current = 0;
    if (animStateRef.current === 'pet' || animStateRef.current === 'cuddle') {
      if (petLeaveTimerRef.current !== null) {
        window.clearTimeout(petLeaveTimerRef.current);
      }
      petLeaveTimerRef.current = window.setTimeout(() => {
        petLeaveTimerRef.current = null;
        if (
          lastPetTickRef.current === 0 &&
          (animStateRef.current === 'pet' || animStateRef.current === 'cuddle')
        ) {
          if (petEnergyRef.current > 0.35) {
            flashWhisper('Purr…', 1300);
          }
          requestState('idle', true);
        }
      }, 900);
    }
  }, [flashWhisper, requestState]);

  // Deliberate nose boop (never accidental during drag)
  const handleNoseClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (!(prefsRef.current.boopEnabled ?? prefsRef.current.pettingEnabled) || dragRef.current?.moved) return;
      markCompanionAudioGesture();
      triggerSparkles();
      requestState('boop', true);
      flashWhisper('Boop!', 900);
      playChirp(prefsRef.current.sound, soundOpts);
    },
    [flashWhisper, requestState, soundOpts, triggerSparkles]
  );

  // Deliberate drag & reposition (saves exact new resting position)
  const handleBodyPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    markCompanionAudioGesture();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      screenX: e.screenX,
      screenY: e.screenY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      moved: false,
    };
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!d.moved && Math.hypot(dx, dy) > 6) {
        d.moved = true;
        targetRef.current.active = false;
        pendingReminderRef.current = null;
        if (noticeTimerRef.current !== null) {
          window.clearTimeout(noticeTimerRef.current);
          noticeTimerRef.current = null;
        }
        tripPhaseRef.current = 'resting';
        setIsDragging(true);
        requestState('dragged', true);
        playPawTap(prefsRef.current.sound, soundOpts);
      }
      if (!d.moved) return;

      if (standaloneWindow && window.oraculumDesktop) {
        const sdx = e.screenX - d.screenX;
        const sdy = e.screenY - d.screenY;
        d.screenX = e.screenX;
        d.screenY = e.screenY;
        posRef.current = { x: posRef.current.x + sdx, y: posRef.current.y + sdy };
        // Deliberate user drag PERSISTS the new resting position!
        window.oraculumDesktop.moveWindowBy(sdx, sdy, true);
      } else {
        const maxX = Math.max(8, window.innerWidth - stageW - 8);
        const maxY = Math.max(8, window.innerHeight - stageH - 8);
        const nextX = Math.round(Math.min(maxX, Math.max(8, d.origX + dx)));
        const nextY = Math.round(Math.min(maxY, Math.max(8, d.origY + dy)));
        locRef.current.x = nextX;
        locRef.current.y = nextY;
        posRef.current = { x: nextX, y: nextY };
        setPos({ x: nextX, y: nextY });
      }
    };
    const onUp = () => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;
      if (d.moved) {
        setIsDragging(false);
        restingPosRef.current = { x: Math.round(posRef.current.x), y: Math.round(posRef.current.y) };
        if (standaloneWindow && window.oraculumDesktop) {
          void window.oraculumDesktop.getWindowBounds().then((b) => {
            restingPosRef.current = { x: Math.round(b.x), y: Math.round(b.y) };
            posRef.current = restingPosRef.current;
            locRef.current.x = b.x;
            locRef.current.y = b.y;
          });
        } else {
          saveXY(restingPosRef.current.x, restingPosRef.current.y);
        }
        requestState('idle', true);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [requestState, soundOpts, stageH, stageW, standaloneWindow]);

  const handleDoubleClick = useCallback(() => {
    markCompanionAudioGesture();
    const action = prefsRef.current.doubleClickAction;
    if (action === 'open-oraculum') {
      if (standaloneWindow && window.oraculumDesktop) {
        window.oraculumDesktop.openMainWindow('/observatory');
      } else {
        navigate('/observatory');
        requestState('celebrate', true);
        playMeow(prefsRef.current.sound, soundOpts);
      }
    } else if (action === 'toggle-star') {
      if (!starActiveRef.current) launchStarToy();
      else stopStarToy();
    }
  }, [launchStarToy, navigate, requestState, soundOpts, standaloneWindow, stopStarToy]);

  // Real ORACULUM notification integration (ONLY automatic movement trigger!)
  const evaluateReminder = useCallback(
    async (force = false) => {
      if (!settings || !isVisible) return;
      if (!force && !settings.notifications.enabled) return;

      const now = new Date();
      const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dateKey = getLocalDateKey(now);
      const monthKey = getMonthKey(dateKey);
      const wakeStart = settings.notifications.wakingHoursStart ?? '07:30';
      const wakeEnd = settings.notifications.wakingHoursEnd ?? '22:00';
      const hydIntervalMs = (settings.notifications.hydrationIntervalMinutes ?? 90) * 60 * 1000;
      const lastHydMs = Number(localStorage.getItem('oraculum_last_hyd_prompt_ms') || '0');
      const hydrationIntervalDue = force || Date.now() - lastHydMs >= hydIntervalMs;

      const [
        hydSummary,
        stepsSummary,
        allTasks,
        allHabits,
        allEvents,
        studySessions,
        readingSessions,
        workoutSessions,
        treasuryConfig,
        txs,
        goals,
        contribs,
      ] = await Promise.all([
        hydrationRepository.getSummaryForDate(dateKey),
        stepsRepository.getSummaryForDate(dateKey),
        db.tasks.toArray(),
        db.habits.toArray(),
        db.calendarEvents.toArray(),
        db.studySessions.where('date').equals(dateKey).toArray(),
        db.readingSessions.where('date').equals(dateKey).toArray(),
        db.workoutSessions.toArray(),
        treasuryRepository.getConfig(),
        treasuryRepository.listTransactions(),
        treasuryRepository.listSavingsGoals(),
        treasuryRepository.listSavingsContributions(),
      ]);

      const openTasksToday = allTasks.filter((t) => !t.completed && t.dueDate?.startsWith(dateKey));
      const overdueTasksCount = allTasks.filter(
        (t) => !t.completed && t.dueDate && t.dueDate.slice(0, 10) < dateKey
      ).length;
      const uncompletedHabitsCount = allHabits.filter(
        (h) => !h.paused && !h.completedDates.includes(dateKey)
      ).length;
      const studyMinToday = studySessions.reduce((s, x) => s + x.durationMin, 0);
      const readingPagesToday = readingSessions.reduce((s, x) => s + x.pagesRead, 0);
      const workoutsCompletedToday = workoutSessions.filter((w) =>
        w.startedAt.startsWith(dateKey)
      ).length;
      const scheduledWorkout = allEvents.find(
        (e) => e.category === 'workout' && !e.completed && e.startAt.startsWith(dateKey)
      );

      let upcomingEvent: { id: string; title: string; minutesUntil: number } | null = null;
      for (const evt of allEvents) {
        if (evt.completed || evt.allDay) continue;
        const t = new Date(evt.startAt).getTime();
        if (Number.isNaN(t)) continue;
        const mins = (t - now.getTime()) / 60000;
        if (mins >= 0 && mins <= 60 && (!upcomingEvent || mins < upcomingEvent.minutesUntil)) {
          upcomingEvent = { id: evt.id, title: evt.title, minutesUntil: mins };
        }
      }

      const dailyFin = computeDailyBudgetSummary(txs, treasuryConfig.dailyBudget, dateKey);
      const savSummary = computeSavingsSummary(
        goals,
        contribs,
        treasuryConfig.monthlySavingsTarget,
        monthKey,
        1
      );
      const nearGoal = savSummary.goalSummaries
        .filter((g) => g.percentCompleted >= 75 && g.percentCompleted < 100)
        .sort((a, b) => b.percentCompleted - a.percentCompleted)[0];

      const unreadCentral = notifications.find((n) => !n.read);
      const rawMap = readSuppressedMap();
      const suppressedKeys = new Set<string>();
      for (const [k, exp] of Object.entries(rawMap)) {
        if (exp > Date.now()) suppressedKeys.add(k);
      }

      const picked = selectNextCatReminder({
        enabled: true,
        quietHoursEnabled: Boolean(settings.notifications.quietHoursEnabled),
        quietHoursStart: settings.notifications.quietHoursStart ?? '22:00',
        quietHoursEnd: settings.notifications.quietHoursEnd ?? '07:30',
        nowHHMM,
        isWritingOrStudying: !force && isQuietWorkSession,
        hydrationMlToday: hydSummary.today.totalMl,
        hydrationGoalMl: hydSummary.today.targetMl,
        hydrationEnabled: settings.notifications.hydration,
        hydrationIntervalDue,
        wakingHoursStart: wakeStart,
        wakingHoursEnd: wakeEnd,
        stepsToday: stepsSummary.today.totalSteps,
        stepsGoalDaily: stepsSummary.today.targetSteps,
        stepsEnabled: settings.notifications.steps ?? true,
        studyMinToday,
        studyEnabled: settings.notifications.study,
        activeStudyMinutes: studyTimerRunning && timerMode !== 'break' ? getElapsedMinutesForSave() : 0,
        openTasksTodayCount: openTasksToday.length,
        firstTaskToday: openTasksToday[0]
          ? { id: openTasksToday[0].id, title: openTasksToday[0].title }
          : null,
        overdueTasksCount,
        uncompletedHabitsCount,
        habitsEnabled: settings.notifications.habits ?? true,
        almanacEnabled: settings.notifications.almanac,
        readingPagesToday,
        readingEnabled: settings.notifications.reading ?? true,
        scheduledWorkoutTodayTitle: scheduledWorkout?.title ?? null,
        workoutsEnabled: settings.notifications.workouts ?? true,
        workoutsCompletedToday,
        financeEnabled: settings.notifications.finance ?? false,
        dailyAllowanceExceededBy: dailyFin.exceededBy,
        nearSavingsGoal: nearGoal
          ? { title: nearGoal.goal.title, percent: nearGoal.percentCompleted }
          : null,
        unreadCentralNotification: unreadCentral
          ? {
              id: unreadCentral.id,
              title: unreadCentral.title,
              message: unreadCentral.message,
              actionRoute: unreadCentral.actionRoute,
            }
          : null,
        upcomingEvent,
        customReminders: settings.notifications.customCatReminders ?? [],
        suppressedKeys: force ? new Set<string>() : suppressedKeys,
      });

      if (!picked) {
        if (force) {
          await beginNotificationTrip({
            key: 'cat:all-clear',
            category: 'rest',
            title: 'Cozy Rest',
            message: 'Meow — everything looks peaceful right now. Take a calm breath.',
            actionLabel: 'Open Sanctuary',
            actionRoute: '/sanctuary',
          });
        }
        return;
      }

      if (picked.category === 'hydration') {
        try {
          localStorage.setItem('oraculum_last_hyd_prompt_ms', String(Date.now()));
        } catch {
          // Ignore
        }
      }

      if (!picked.notificationId && picked.category !== 'rest') {
        const ts = new Date().toISOString();
        const existingToday = await db.notifications
          .filter((n) => n.title === picked.title && n.createdAt.startsWith(dateKey))
          .first();
        if (!existingToday) {
          await db.notifications.put({
            id: `cat_${Date.now().toString(36)}`,
            title: picked.title,
            message: picked.message,
            category: mapToAppNotifCategory(picked.category),
            read: false,
            actionRoute: picked.actionRoute,
            createdAt: ts,
            updatedAt: ts,
          });
        }
      }

      await beginNotificationTrip(picked);
    },
    [
      beginNotificationTrip,
      getElapsedMinutesForSave,
      isQuietWorkSession,
      isVisible,
      notifications,
      settings,
      studyTimerRunning,
      timerMode,
    ]
  );

  useEffect(() => {
    if (!isVisible) return;
    const intervalMs = getFrequencyIntervalMs(settings?.notifications.frequency);
    const id = window.setInterval(() => {
      void evaluateReminder(false);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [evaluateReminder, isVisible, settings?.notifications.frequency]);

  useEffect(() => {
    if (summonSignal > 0 && isVisible) {
      void evaluateReminder(true);
    }
  }, [summonSignal, isVisible, evaluateReminder]);

  const closeBubbleAndReturn = useCallback(() => {
    setBubbleVisible(false);
    returnToRestingPosition();
  }, [returnToRestingPosition]);

  // Auto-hide notification bubble after 16s unless hovered -> smoothly walks back to exact resting position!
  useEffect(() => {
    if (!bubbleVisible || bubbleHovered) return;
    const t = window.setTimeout(() => {
      closeBubbleAndReturn();
    }, 16_000);
    return () => window.clearTimeout(t);
  }, [bubbleVisible, bubbleHovered, activeReminder, closeBubbleAndReturn]);

  if (!standaloneWindow && isDesktopShell()) return null;
  if (!isVisible) return null;

  const realmDesc = getRealmActivityDescriptor(activeRealm);
  const snoozeMins = settings?.notifications.snoozeMinutes ?? 30;
  const bubbleOnLeft = standaloneWindow || pos.x >= 290;

  const handleDismiss = async () => {
    if (!activeReminder) return;
    writeSuppressedKey(activeReminder.key, 4 * 60 * 60 * 1000);
    if (activeReminder.notificationId) await dismissNotification(activeReminder.notificationId);
    closeBubbleAndReturn();
  };

  const handleSnooze = async () => {
    if (!activeReminder) return;
    writeSuppressedKey(activeReminder.key, snoozeMins * 60 * 1000);
    if (activeReminder.notificationId)
      await snoozeNotification(activeReminder.notificationId, snoozeMins);
    closeBubbleAndReturn();
    showToast(`Your companion will check back in ${snoozeMins} minutes.`, 'info');
  };

  const handleMarkComplete = async () => {
    if (!activeReminder) return;
    if (activeReminder.category === 'hydration') {
      await hydrationRepository.addIntake(250, getLocalDateKey());
      await refreshProfile();
      showToast('Logged +250 ml water.', 'success');
    } else if (activeReminder.taskId) {
      await almanacRepository.toggleTaskComplete(activeReminder.taskId);
      await refreshProfile();
      showToast('Task completed (+15 XP).', 'success');
    }
    writeSuppressedKey(activeReminder.key, 3 * 60 * 60 * 1000);
    if (activeReminder.notificationId) await markNotificationRead(activeReminder.notificationId);
    closeBubbleAndReturn();
  };

  return (
    <>
      {/* Deliberate-only Glowing Star Toy (visible ONLY when Play Mode is active) */}
      {starActive && prefs.starChasingEnabled && (
        <div
          aria-hidden="true"
          data-star-toy="active"
          className={`pointer-events-none fixed z-40 ${reducedMotion ? '' : 'cat-play-star'}`}
          style={{
            left: starScreenPos.x - 14,
            top: starScreenPos.y - 14,
          }}
        >
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path
              d="M14 1l3.3 9.2L27 14l-9.7 3.8L14 27l-3.3-9.2L1 14l9.7-3.8L14 1Z"
              fill="#F4DB69"
              stroke="#24202B"
              strokeWidth="1.4"
            />
          </svg>
        </div>
      )}

      <div
        data-trip-phase={tripPhaseRef.current}
        className={
          standaloneWindow
            ? 'pointer-events-none fixed inset-0 flex items-end justify-end'
            : 'pointer-events-none fixed z-30 flex items-end'
        }
        style={
          standaloneWindow
            ? { background: 'transparent' }
            : {
                left: `${Math.round(pos.x)}px`,
                top: `${Math.round(pos.y)}px`,
                background: 'transparent',
              }
        }
        aria-label="ORACULUM desktop cat companion"
      >
        {/* Notification speech bubble */}
        {bubbleVisible && activeReminder && (
          <aside
            data-bubble-side={bubbleOnLeft ? 'left' : 'right'}
            onMouseEnter={() => {
              setBubbleHovered(true);
              setDesktopIgnore(false);
            }}
            onMouseLeave={() => setBubbleHovered(false)}
            className={`pointer-events-auto library-card-elevated watercolor-paper stardust-overlay rounded-2xl border p-3.5 ${
              standaloneWindow
                ? 'max-w-[215px]'
                : bubbleOnLeft
                ? 'absolute right-full bottom-2 mr-2 w-64 max-w-[72vw]'
                : 'absolute bottom-2 left-full ml-2 w-64 max-w-[72vw]'
            }`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-brass)',
              boxShadow: 'var(--shadow-card), 0 0 24px -6px var(--glow-accent)',
            }}
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span
                className="text-[10px] font-semibold tracking-widest uppercase"
                style={{ color: 'var(--accent-primary)' }}
              >
                ✦ {activeReminder.title}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="View all notifications"
                  onClick={() => {
                    closeBubbleAndReturn();
                    onOpenNotifications();
                  }}
                  className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
                >
                  <Bell className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label="Companion settings"
                  onClick={() => {
                    closeBubbleAndReturn();
                    if (standaloneWindow && window.oraculumDesktop) {
                      window.oraculumDesktop.openMainWindow('/settings?tab=companion');
                    } else {
                      navigate('/settings?tab=companion');
                    }
                  }}
                  className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
                >
                  <Settings className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label="Dismiss reminder"
                  onClick={() => void handleDismiss()}
                  className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p
              className="font-journal text-xs leading-snug italic sm:text-sm"
              style={{ color: 'var(--text-primary)' }}
            >
              “{activeReminder.message}”
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleMarkComplete()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold"
                style={{ background: 'var(--accent-primary)', color: 'var(--text-on-accent)' }}
              >
                {activeReminder.category === 'hydration' ? (
                  <>
                    <Droplets className="h-3 w-3" /> +250 ml
                  </>
                ) : (
                  <>
                    <Check className="h-3 w-3" /> Complete
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={async () => {
                  writeSuppressedKey(activeReminder.key, 2 * 60 * 60 * 1000);
                  if (activeReminder.notificationId)
                    await markNotificationRead(activeReminder.notificationId);
                  closeBubbleAndReturn();
                  if (standaloneWindow && window.oraculumDesktop) {
                    window.oraculumDesktop.openMainWindow(activeReminder.actionRoute);
                  } else {
                    navigate(activeReminder.actionRoute);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px]"
                style={{ color: 'var(--text-primary)', border: '1px solid var(--border-brass)' }}
              >
                <ExternalLink className="h-3 w-3" /> {activeReminder.actionLabel}
              </button>

              <button
                type="button"
                onClick={() => void handleSnooze()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px]"
                style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}
              >
                <Clock className="h-3 w-3" /> {snoozeMins}m
              </button>
            </div>
          </aside>
        )}

        {/* Transparent HiDPI Sprite Canvas Stage (hood ALWAYS UP, zero box/frame, integer px) */}
        <div
          ref={catWrapRef}
          className="pointer-events-none relative shrink-0"
          style={{ width: stageW, height: stageH, background: 'transparent' }}
          onMouseEnter={() => {
            setShowControls(true);
            setDesktopIgnore(false);
          }}
          onMouseLeave={() => {
            setShowControls(false);
            if (standaloneWindow && !bubbleVisible && !starActive) {
              setDesktopIgnore(true);
            }
          }}
        >
          {statusWhisper && (
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
              style={{
                top: Math.max(2, Math.round(stageH - catPx - 44)),
                background: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
                color: 'var(--accent-primary)',
                border: '1px solid var(--border-brass)',
              }}
            >
              {statusWhisper}
            </div>
          )}

          {/* Minimal hover controls — centered cleanly over cat head, NO hood toggle */}
          {showControls && !isDragging && (
            <div
              className="pointer-events-auto absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full px-1.5 py-0.5"
              style={{
                top: Math.max(2, Math.round(stageH - catPx - 42)),
                background: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
                border: '1px solid var(--border-brass)',
              }}
            >
              {prefs.starChasingEnabled && (
                <button
                  type="button"
                  title={starActive ? 'Stop Star Play' : 'Play with Star'}
                  aria-label={starActive ? 'Stop Star Play' : 'Play with Star'}
                  onClick={(e) => {
                    e.stopPropagation();
                    markCompanionAudioGesture();
                    if (!starActive) launchStarToy();
                    else stopStarToy();
                  }}
                  className="cursor-pointer rounded-full p-1 hover:bg-white/10"
                  style={{ color: starActive ? '#F4DB69' : 'var(--accent-primary)' }}
                >
                  <Sparkles className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                title={`Activity: ${realmDesc.label} · Open Companion Settings`}
                aria-label="Open Companion Settings"
                onClick={(e) => {
                  e.stopPropagation();
                  if (standaloneWindow && window.oraculumDesktop) {
                    window.oraculumDesktop.openMainWindow('/settings?tab=companion');
                  } else {
                    navigate('/settings?tab=companion');
                  }
                }}
                className="cursor-pointer rounded-full p-1 hover:bg-white/10"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Settings className="h-3 w-3" />
              </button>
              <button
                type="button"
                title="Hide companion (Alt+Shift+C to show)"
                aria-label="Hide companion"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!settings) return;
                  void updateSettings({
                    companion: { ...prefs, visible: false },
                    notifications: { ...settings.notifications, catCompanionEnabled: false },
                  });
                  if (window.oraculumDesktop) window.oraculumDesktop.setVisible(false);
                  showToast(
                    'Companion hidden. Press Alt+Shift+C or open Settings → Companion to show.',
                    'info'
                  );
                }}
                className="cursor-pointer rounded-full p-1 hover:bg-white/10"
                style={{ color: 'var(--accent-blush)' }}
              >
                <EyeOff className="h-3 w-3" />
              </button>
            </div>
          )}

          <CompanionSpriteStage
            state={animState}
            realm={activeRealm}
            facing={facing}
            stageWidthPx={stageW}
            stageHeightPx={stageH}
            catHeightPx={catPx}
            dpr={dpr}
            reducedMotion={reducedMotion}
            isDragging={isDragging}
            showSparkles={sparkleBurstKey > 0}
            onSequenceComplete={handleSequenceComplete}
            onHeadPointerMove={handleHeadPointerMove}
            onHeadPointerLeave={handleHeadPointerLeave}
            onNoseClick={handleNoseClick}
            onBodyPointerDown={handleBodyPointerDown}
            onDoubleClick={handleDoubleClick}
          />
        </div>
      </div>
    </>
  );
}
