import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Check, Clock, Droplets, ExternalLink, Settings, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useStudyTimer } from '../../context/StudyTimerContext';
import { useToast } from '../../context/ToastContext';
import {
  markUserAudioInteraction,
  playTwinkleChime,
  registerAudioGestureUnlock,
} from '../../data/chimeSound';
import {
  selectNextCatReminder,
  type CatReminderCandidate,
  type CatReminderCategory,
} from '../../data/companionRules';
import { db } from '../../data/db';
import { almanacRepository } from '../../data/repositories/almanacRepository';
import { hydrationRepository } from '../../data/repositories/hydrationRepository';
import { stepsRepository } from '../../data/repositories/stepsRepository';
import { treasuryRepository } from '../../data/repositories/treasuryRepository';
import {
  computeDailyBudgetSummary,
  computeSavingsSummary,
  getLocalDateKey,
  getMonthKey,
} from '../../data/treasuryCalculations';
import type { AppNotification } from '../../types/models';

const CAT_SNOOZE_KEY = 'oraculum_cat_suppressed_v1';

interface SuppressedMap {
  [key: string]: number; // expiry epoch ms
}

function readSuppressedMap(): SuppressedMap {
  try {
    const raw = localStorage.getItem(CAT_SNOOZE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SuppressedMap;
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

/**
 * Illustrated Black Cat Familiar:
 * Theme-aware soft celestial halo, animated blinking amber eyes, delicate cream-gold bow,
 * swaying curved tail, subtle twitching ear, and arrival sparkling particles.
 */
function BlackCatIllustration({
  reducedMotion,
  showSparkles,
}: {
  reducedMotion: boolean;
  showSparkles: boolean;
}) {
  return (
    <div
      className="relative shrink-0 select-none"
      style={{
        filter: 'drop-shadow(0 6px 18px var(--glow-accent))',
      }}
    >
      {/* Arrival sparkling star burst */}
      {showSparkles && !reducedMotion && (
        <svg
          width="104"
          height="104"
          viewBox="0 0 104 104"
          fill="none"
          aria-hidden="true"
          className="cat-sparkle-burst pointer-events-none absolute -top-3 -right-2"
        >
          <path d="M18 22l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6L18 22Z" fill="var(--accent-primary)" />
          <path d="M84 14l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2L84 14Z" fill="var(--accent-arcane)" />
          <circle cx="14" cy="54" r="2" fill="var(--accent-blush)" />
          <circle cx="90" cy="48" r="1.8" fill="var(--accent-primary)" />
          <circle cx="44" cy="10" r="1.6" fill="var(--text-secondary)" />
        </svg>
      )}

      <svg
        width="84"
        height="84"
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        className={reducedMotion ? '' : 'animate-float'}
      >
        {/* Tiny floating nocturnal star beside cat */}
        <g opacity="0.88" className={reducedMotion ? '' : 'animate-twinkle'}>
          <path
            d="M22 23l1.3 3 3 1.3-3 1.3-1.3 3-1.3-3-3-1.3 3-1.3L22 23Z"
            fill="var(--accent-primary)"
          />
          <circle cx="14" cy="36" r="1.2" fill="var(--text-secondary)" />
        </g>

        {/* Gently swaying curved obsidian tail */}
        <g className={reducedMotion ? '' : 'cat-tail-sway'}>
          <path
            d="M52 78c-16 0-27 1-31-4-3-4-1-10 3-10 3 0 4 5 1 7"
            stroke="#090B12"
            strokeWidth="5.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M52 78c-16 0-27 1-31-4"
            stroke="var(--border-brass)"
            strokeWidth="0.9"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/* Seated silhouette */}
        <path
          d="M44 79c-2-12 2-27 11-36l14-2c6 10 8 24 6 38H44Z"
          fill="#0D1018"
          stroke="var(--border-brass)"
          strokeWidth="0.9"
        />

        {/* Paws & front legs */}
        <path d="M62 56v23M69 57v22" stroke="#181C29" strokeWidth="1.1" strokeLinecap="round" />

        {/* Head & Left Ear */}
        <path
          d="M49 32L51 16l9 8h10l7-9 1 16c2 6-1 13-13 14-12 0-17-6-16-13Z"
          fill="#0D1018"
          stroke="var(--border-brass)"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        {/* Animated slightly twitching right ear tip highlight */}
        <g className={reducedMotion ? '' : 'cat-ear-twitch'}>
          <path d="M52.5 28L53.5 19.5l4.5 4.2Z" fill="#E6D2B5" opacity="0.72" />
          <path d="M74 27l2-9.5-4.5 4.5Z" fill="#E6D2B5" opacity="0.45" />
        </g>

        {/* Glowing golden amber eyes with blink animation */}
        <g className={reducedMotion ? '' : 'cat-eye-blink'}>
          <ellipse cx="58.5" cy="34.5" rx="2.7" ry="2.2" fill="#F2C14E" />
          <ellipse cx="67.5" cy="34.5" rx="2.6" ry="2.2" fill="#F2C14E" />
          <ellipse cx="58.7" cy="34.5" rx="0.85" ry="1.8" fill="#0B0D14" />
          <ellipse cx="67.3" cy="34.5" rx="0.85" ry="1.8" fill="#0B0D14" />
        </g>

        {/* Delicate cream-gold ribbon bow */}
        <path d="M54 45l11 3-11 4V45Z" fill="#F2E7CF" stroke="#B79E6B" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M77 45l-11 3 11 4V45Z" fill="#F2E7CF" stroke="#B79E6B" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M64 49l-4 10 5-2 2-8Z" fill="#E8DAC0" stroke="#B79E6B" strokeWidth="0.8" />
        <path d="M68 49l5 9-5-2-2-7Z" fill="#E8DAC0" stroke="#B79E6B" strokeWidth="0.8" />
        <circle cx="65.5" cy="48" r="2.2" fill="#F6EEDD" stroke="#B79E6B" strokeWidth="0.9" />
      </svg>
    </div>
  );
}

export function EnchantedCatCompanion({
  summonSignal,
  onOpenNotifications,
}: {
  summonSignal: number;
  onOpenNotifications: () => void;
}) {
  const {
    settings,
    notifications,
    addNotification,
    markNotificationRead,
    snoozeNotification,
    dismissNotification,
    refreshProfile,
  } = useApp();
  const { running: studyTimerRunning, timerMode, customMin, secondsVal } = useStudyTimer();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [sparkleKey, setSparkleKey] = useState(0);
  const [activeReminder, setActiveReminder] = useState<CatReminderCandidate | null>(null);
  const recordedTodayRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    registerAudioGestureUnlock();
  }, []);

  const surfaceReminder = useCallback(
    async (candidate: CatReminderCandidate, syncToCentral = true) => {
      let linkedNotifId = candidate.notificationId;

      if (syncToCentral && !linkedNotifId && candidate.key !== 'cat:greeting') {
        const todayTag = getLocalDateKey();
        const dedupeTag = `${todayTag}:${candidate.key}`;
        if (!recordedTodayRef.current.has(dedupeTag)) {
          recordedTodayRef.current.add(dedupeTag);
          const alreadyExists = notifications.some(
            (n) =>
              n.title === candidate.title &&
              n.createdAt.slice(0, 10) === todayTag &&
              !n.read
          );
          if (!alreadyExists) {
            const created = await addNotification({
              title: candidate.title,
              message: candidate.message,
              category: mapToAppNotifCategory(candidate.category),
              actionRoute: candidate.actionRoute,
            });
            linkedNotifId = created.id;
          }
        }
      }

      setActiveReminder({ ...candidate, notificationId: linkedNotifId });
      setSparkleKey((k) => k + 1);
      setVisible(true);

      const soundEnabled = settings?.notifications.soundEnabled !== false;
      const soundVolume = settings?.notifications.soundVolume ?? 0.45;
      playTwinkleChime(soundVolume, soundEnabled);
    },
    [addNotification, notifications, settings?.notifications.soundEnabled, settings?.notifications.soundVolume]
  );

  const evaluateAndShow = useCallback(
    async (manualSummon: boolean) => {
      if (!settings) return;
      const np = settings.notifications;
      if (!manualSummon && (np.catCompanionEnabled === false || !np.enabled)) {
        setVisible(false);
        return;
      }

      const activeEl = document.activeElement as HTMLElement | null;
      const isTyping = Boolean(
        activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.isContentEditable)
      );
      if (!manualSummon && isTyping) {
        return;
      }

      // Only suppress non-break study chimes while timer is running and user hasn't hit 25m break
      const activeStudyMinutes = !studyTimerRunning
        ? 0
        : timerMode === 'stopwatch'
          ? Math.floor(secondsVal / 60)
          : Math.max(
              0,
              Math.floor(
                ((timerMode === 'pomodoro' ? 25 : timerMode === 'break' ? 5 : Math.max(1, customMin)) * 60 -
                  secondsVal) /
                  60
              )
            );
      const isWritingOrStudying =
        !manualSummon && (isTyping || (studyTimerRunning && activeStudyMinutes < 25));

      const todayKey = getLocalDateKey();
      const monthKey = getMonthKey(todayKey);
      const now = new Date();
      const nowMs = now.getTime();
      const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const [
        hydrationSummary,
        stepsSummary,
        allTasks,
        allEvents,
        allHabits,
        allStudy,
        allRead,
        allWorkouts,
        treasuryConfig,
        financeTransactions,
        savingsGoals,
        savingsContributions,
      ] = await Promise.all([
        hydrationRepository.getSummaryForDate(todayKey),
        stepsRepository.getSummaryForDate(todayKey),
        db.tasks.toArray(),
        db.calendarEvents.toArray(),
        db.habits.toArray(),
        db.studySessions.toArray(),
        db.readingSessions.toArray(),
        db.workoutSessions.toArray(),
        treasuryRepository.getConfig(),
        treasuryRepository.listTransactions(),
        treasuryRepository.listSavingsGoals(),
        treasuryRepository.listSavingsContributions(),
      ]);

      const hydrationMlToday = hydrationSummary.today.totalMl;
      const stepsToday = stepsSummary.today.totalSteps;
      const hydIntervalMin = settings.notifications.hydrationIntervalMinutes ?? 90;
      let hydrationIntervalDue = true;
      try {
        const lastHydPrompt = Number(localStorage.getItem('oraculum_last_hyd_prompt_ms') || 0);
        if (!manualSummon && lastHydPrompt > 0) {
          hydrationIntervalDue = nowMs - lastHydPrompt >= hydIntervalMin * 60 * 1000;
        }
      } catch {
        // Ignore storage errors
      }
      const studyMinToday = allStudy
        .filter((s) => s.date === todayKey)
        .reduce((sum, s) => sum + s.durationMin, 0);
      const readingPagesToday = allRead
        .filter((r) => r.date === todayKey)
        .reduce((sum, r) => sum + r.pagesRead, 0);

      const tasksToday = allTasks.filter((t) => !t.completed && t.dueDate === todayKey);
      const overdueTasksCount = allTasks.filter(
        (t) => !t.completed && t.dueDate && t.dueDate < todayKey
      ).length;
      const uncompletedHabitsCount = allHabits.filter(
        (h) => !h.paused && !h.completedDates.includes(todayKey)
      ).length;

      // Upcoming calendar event within 60 minutes today
      const upcomingEventRow = allEvents
        .filter((ev) => ev.startAt.startsWith(todayKey) && ev.startAt.length >= 16)
        .map((ev) => {
          const evDate = new Date(ev.startAt);
          const diffMin = (evDate.getTime() - nowMs) / 60000;
          return { id: ev.id, title: ev.title, minutesUntil: diffMin };
        })
        .filter((ev) => ev.minutesUntil >= 0 && ev.minutesUntil <= 60)
        .sort((a, b) => a.minutesUntil - b.minutesUntil)[0] ?? null;

      // Planned workout event today & completed workout check
      const scheduledWorkoutEv = allEvents.find(
        (ev) => ev.category === 'workout' && ev.startAt.startsWith(todayKey)
      );
      const workoutsCompletedToday = allWorkouts.filter((w) =>
        w.startedAt.startsWith(todayKey)
      ).length;

      // Treasury signals
      const dailySummary = computeDailyBudgetSummary(
        financeTransactions,
        treasuryConfig.dailyBudget,
        todayKey
      );
      const savingsSummary = computeSavingsSummary(
        savingsGoals,
        savingsContributions,
        treasuryConfig.monthlySavingsTarget,
        monthKey
      );
      const nearGoal = savingsSummary.goalSummaries
        .map((g) => ({ title: g.goal.title, percent: g.percentCompleted }))
        .find((g) => g.percent >= 75 && g.percent < 100) ?? null;

      // Unread central notifications not snoozed
      const nowIso = now.toISOString();
      const unreadCentral =
        notifications.find(
          (n) => !n.read && (!n.snoozedUntil || n.snoozedUntil <= nowIso)
        ) ?? null;

      const suppressed = readSuppressedMap();
      const suppressedKeys = new Set<string>(
        Object.entries(suppressed)
          .filter(([, exp]) => exp > nowMs)
          .map(([k]) => k)
      );

      const candidate = selectNextCatReminder({
        enabled: manualSummon ? true : np.catCompanionEnabled !== false,
        quietHoursEnabled: manualSummon ? false : Boolean(np.quietHoursEnabled),
        quietHoursStart: np.quietHoursStart ?? '22:00',
        quietHoursEnd: np.quietHoursEnd ?? '07:30',
        nowHHMM,
        isWritingOrStudying,
        hydrationMlToday,
        hydrationGoalMl: settings.hydrationGoalMl ?? 2000,
        hydrationEnabled: np.hydration,
        hydrationIntervalDue,
        wakingHoursStart: np.wakingHoursStart ?? '07:30',
        wakingHoursEnd: np.wakingHoursEnd ?? '22:00',
        stepsToday,
        stepsGoalDaily: settings.stepsGoalDaily ?? 8000,
        stepsEnabled: np.steps !== false,
        studyMinToday,
        studyEnabled: np.study,
        activeStudyMinutes,
        openTasksTodayCount: tasksToday.length,
        firstTaskToday: tasksToday[0] ? { id: tasksToday[0].id, title: tasksToday[0].title } : null,
        overdueTasksCount,
        uncompletedHabitsCount,
        habitsEnabled: np.habits !== false,
        almanacEnabled: np.almanac,
        readingPagesToday,
        readingEnabled: np.reading ?? true,
        scheduledWorkoutTodayTitle: scheduledWorkoutEv?.title ?? null,
        workoutsEnabled: np.workouts !== false,
        workoutsCompletedToday,
        financeEnabled: Boolean(np.finance),
        dailyAllowanceExceededBy: dailySummary.exceededBy,
        nearSavingsGoal: nearGoal,
        unreadCentralNotification: unreadCentral
          ? {
              id: unreadCentral.id,
              title: unreadCentral.title,
              message: unreadCentral.message,
              actionRoute: unreadCentral.actionRoute,
            }
          : null,
        upcomingEvent: upcomingEventRow,
        customReminders: np.customCatReminders ?? [],
        suppressedKeys: manualSummon ? new Set<string>() : suppressedKeys,
      });

      if (candidate) {
        if (candidate.category === 'hydration') {
          try {
            localStorage.setItem('oraculum_last_hyd_prompt_ms', String(Date.now()));
          } catch {
            // Ignore storage errors
          }
        }
        await surfaceReminder(candidate, !candidate.notificationId);
      } else if (manualSummon) {
        await surfaceReminder(
          {
            key: 'cat:greeting',
            category: 'rest',
            title: 'Midnight Familiar',
            message: 'All is peaceful across your personal universe tonight, starlight.',
            actionLabel: 'Explore Observatory',
            actionRoute: '/observatory',
          },
          false
        );
      }
    },
    [customMin, notifications, secondsVal, settings, studyTimerRunning, surfaceReminder, timerMode]
  );

  // Manual summon toggle from top bar Cat icon
  useEffect(() => {
    if (summonSignal === 0) return;
    markUserAudioInteraction();
    setVisible((prev) => {
      if (prev) return false;
      void evaluateAndShow(true);
      return true;
    });
  }, [summonSignal, evaluateAndShow]);

  // Occasional gentle automatic check based on frequency setting
  useEffect(() => {
    if (!settings || settings.notifications.catCompanionEnabled === false) return;
    const intervalMs = getFrequencyIntervalMs(settings.notifications.frequency);
    const initialTimer = window.setTimeout(() => {
      void evaluateAndShow(false);
    }, 35_000);
    const periodic = window.setInterval(() => {
      void evaluateAndShow(false);
    }, intervalMs);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(periodic);
    };
  }, [settings, evaluateAndShow, location.pathname]);

  // Gently disappear automatically after 18s unless user is hovering/interacting
  useEffect(() => {
    if (!visible || hovered) return;
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 18_000);
    return () => window.clearTimeout(hideTimer);
  }, [visible, hovered, activeReminder]);

  if (!visible || !activeReminder) return null;

  const snoozeMins = settings?.notifications.snoozeMinutes ?? 30;

  const handleDismiss = async () => {
    writeSuppressedKey(activeReminder.key, 4 * 60 * 60 * 1000);
    if (activeReminder.notificationId) {
      await dismissNotification(activeReminder.notificationId);
    }
    setVisible(false);
  };

  const handleSnooze = async () => {
    writeSuppressedKey(activeReminder.key, snoozeMins * 60 * 1000);
    if (activeReminder.notificationId) {
      await snoozeNotification(activeReminder.notificationId, snoozeMins);
    }
    setVisible(false);
    showToast(`Your familiar will check back in ${snoozeMins} minutes.`, 'info');
  };

  const handleMarkComplete = async () => {
    if (activeReminder.category === 'hydration') {
      await hydrationRepository.addIntake(250, getLocalDateKey());
      await refreshProfile();
      showToast('Logged +250 ml water.', 'success');
    } else if (activeReminder.taskId) {
      await almanacRepository.toggleTaskComplete(activeReminder.taskId);
      await refreshProfile();
      showToast('Task completed (+15 XP).', 'success');
    } else {
      showToast('Marked complete!', 'success');
    }
    writeSuppressedKey(activeReminder.key, 3 * 60 * 60 * 1000);
    if (activeReminder.notificationId) {
      await markNotificationRead(activeReminder.notificationId);
    }
    setVisible(false);
  };

  return (
    <aside
      aria-label="Black cat familiar reminder"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="cat-arrive fixed right-4 bottom-20 z-30 flex max-w-sm items-end gap-2 sm:right-6 md:bottom-6"
    >
      <div
        className="library-card-elevated watercolor-paper stardust-overlay rounded-2xl border p-3.5"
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
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setVisible(false);
                onOpenNotifications();
              }}
              title="View all notifications"
              aria-label="View all notifications"
              className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
            >
              <Bell className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setVisible(false);
                navigate('/settings?tab=notifications');
              }}
              title="Familiar & Reminder Settings"
              aria-label="Familiar settings"
              className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
            >
              <Settings className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => void handleDismiss()}
              aria-label="Dismiss cat reminder"
              className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p className="font-journal text-sm leading-snug italic" style={{ color: 'var(--text-primary)' }}>
          “{activeReminder.message}”
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {activeReminder.category === 'hydration' ? (
            <button
              type="button"
              onClick={() => void handleMarkComplete()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: 'var(--accent-primary)', color: 'var(--text-on-accent)' }}
            >
              <Droplets className="h-3 w-3" /> +250 ml
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleMarkComplete()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: 'var(--accent-primary)', color: 'var(--text-on-accent)' }}
            >
              <Check className="h-3 w-3" /> Complete
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              writeSuppressedKey(activeReminder.key, 2 * 60 * 60 * 1000);
              if (activeReminder.notificationId) {
                await markNotificationRead(activeReminder.notificationId);
              }
              setVisible(false);
              navigate(activeReminder.actionRoute);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-white/10"
            style={{
              color: 'var(--text-primary)',
              border: '1px solid var(--border-brass)',
            }}
          >
            <ExternalLink className="h-3 w-3" /> {activeReminder.actionLabel}
          </button>

          <button
            type="button"
            onClick={() => void handleSnooze()}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-white/10"
            style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}
          >
            <Clock className="h-3 w-3" /> Snooze {snoozeMins}m
          </button>

          <button
            type="button"
            onClick={() => {
              setVisible(false);
              onOpenNotifications();
            }}
            className="cursor-pointer rounded-lg px-2 py-1 text-[11px] underline-offset-2 hover:underline"
            style={{ color: 'var(--accent-arcane)' }}
          >
            View All
          </button>
        </div>
      </div>

      <BlackCatIllustration
        key={sparkleKey}
        reducedMotion={Boolean(settings?.reducedMotion)}
        showSparkles={sparkleKey > 0}
      />
    </aside>
  );
}
