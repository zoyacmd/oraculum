export type CatReminderCategory =
  | 'hydration'
  | 'steps'
  | 'event'
  | 'overdue_task'
  | 'task'
  | 'habit'
  | 'study'
  | 'break'
  | 'workout'
  | 'reading'
  | 'finance'
  | 'general'
  | 'rest'
  | 'custom';

export interface CatReminderCandidate {
  key: string;
  category: CatReminderCategory;
  title: string;
  message: string;
  actionLabel: string;
  actionRoute: string;
  notificationId?: string;
  taskId?: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/**
 * Supports both same-day windows (09:00-17:00) and midnight-wrapping quiet hours (22:00-07:30).
 */
export function isWithinQuietHours(nowHHMM: string, startHHMM: string, endHHMM: string): boolean {
  const nowMin = toMinutes(nowHHMM);
  const startMin = toMinutes(startHHMM);
  const endMin = toMinutes(endHHMM);
  if (startMin === endMin) return false;
  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  return nowMin >= startMin || nowMin < endMin;
}

/**
 * Supports same-day waking windows (07:30-22:00) or night-owl schedules wrapping midnight.
 */
export function isWithinWakingHours(nowHHMM: string, wakeStartHHMM: string, wakeEndHHMM: string): boolean {
  const nowMin = toMinutes(nowHHMM);
  const wakeMin = toMinutes(wakeStartHHMM);
  const sleepMin = toMinutes(wakeEndHHMM);
  if (wakeMin === sleepMin) return true;
  if (wakeMin < sleepMin) {
    return nowMin >= wakeMin && nowMin < sleepMin;
  }
  return nowMin >= wakeMin || nowMin < sleepMin;
}

export interface UpcomingEventSignal {
  id: string;
  title: string;
  minutesUntil: number;
}

export interface UnreadNotificationSignal {
  id: string;
  title: string;
  message: string;
  actionRoute?: string;
}

export interface CatReminderContext {
  enabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  nowHHMM: string;
  isWritingOrStudying: boolean;
  hydrationMlToday: number;
  hydrationGoalMl: number;
  hydrationEnabled: boolean;
  hydrationIntervalDue?: boolean;
  wakingHoursStart?: string;
  wakingHoursEnd?: string;
  stepsToday?: number;
  stepsGoalDaily?: number;
  stepsEnabled?: boolean;
  studyMinToday: number;
  studyEnabled: boolean;
  activeStudyMinutes?: number;
  openTasksTodayCount: number;
  firstTaskToday?: { id: string; title: string } | null;
  overdueTasksCount?: number;
  uncompletedHabitsCount?: number;
  habitsEnabled?: boolean;
  almanacEnabled: boolean;
  readingPagesToday: number;
  readingEnabled: boolean;
  scheduledWorkoutTodayTitle?: string | null;
  workoutsEnabled?: boolean;
  workoutsCompletedToday?: number;
  financeEnabled?: boolean;
  dailyAllowanceExceededBy?: number;
  nearSavingsGoal?: { title: string; percent: number } | null;
  unreadCentralNotification?: UnreadNotificationSignal | null;
  upcomingEvent?: UpcomingEventSignal | null;
  customReminders: string[];
  suppressedKeys: Set<string>;
}

export function selectNextCatReminder(ctx: CatReminderContext): CatReminderCandidate | null {
  if (!ctx.enabled || ctx.isWritingOrStudying) return null;
  if (ctx.quietHoursEnabled && isWithinQuietHours(ctx.nowHHMM, ctx.quietHoursStart, ctx.quietHoursEnd)) {
    return null;
  }

  const pool: CatReminderCandidate[] = [];

  // 1. Custom user cat reminders
  for (const custom of ctx.customReminders) {
    const clean = custom.trim();
    if (clean) {
      pool.push({
        key: `custom:${clean.toLowerCase()}`,
        category: 'custom',
        title: 'Custom Familiar Note',
        message: clean,
        actionLabel: 'Open Observatory',
        actionRoute: '/observatory',
      });
    }
  }

  // 2. Time-sensitive upcoming calendar event (within 60 minutes)
  if (ctx.almanacEnabled && ctx.upcomingEvent && ctx.upcomingEvent.minutesUntil >= 0 && ctx.upcomingEvent.minutesUntil <= 60) {
    const mins = Math.max(1, Math.round(ctx.upcomingEvent.minutesUntil));
    pool.push({
      key: `cat:event:${ctx.upcomingEvent.id}`,
      category: 'event',
      title: `Upcoming: ${ctx.upcomingEvent.title}`,
      message: `Your event "${ctx.upcomingEvent.title}" begins in ${mins} ${mins === 1 ? 'minute' : 'minutes'}.`,
      actionLabel: 'Open Almanac',
      actionRoute: '/almanac',
    });
  }

  // 3. Unread central system/realm notification delivered through the black cat
  if (ctx.unreadCentralNotification) {
    pool.push({
      key: `cat:notif:${ctx.unreadCentralNotification.id}`,
      category: 'general',
      title: ctx.unreadCentralNotification.title,
      message: ctx.unreadCentralNotification.message,
      actionLabel: 'Open Section',
      actionRoute: ctx.unreadCentralNotification.actionRoute || '/observatory',
      notificationId: ctx.unreadCentralNotification.id,
    });
  }

  // 4. Break reminder after focused study (>= 25 min continuous session)
  if (ctx.studyEnabled && (ctx.activeStudyMinutes ?? 0) >= 25) {
    pool.push({
      key: 'cat:break',
      category: 'break',
      title: 'Starlight Break Reminder',
      message: `You’ve focused for ${Math.round(ctx.activeStudyMinutes ?? 25)} minutes — stretch and sip some water when ready.`,
      actionLabel: 'Open Study Desk',
      actionRoute: '/academy',
    });
  }

  // 5. Overdue tasks
  if (ctx.almanacEnabled && (ctx.overdueTasksCount ?? 0) > 0) {
    const n = ctx.overdueTasksCount ?? 0;
    pool.push({
      key: 'cat:overdue',
      category: 'overdue_task',
      title: 'Overdue Tasks Check-in',
      message: `You have ${n} earlier ${n === 1 ? 'task' : 'tasks'} waiting softly in The Almanac.`,
      actionLabel: 'View Almanac',
      actionRoute: '/almanac',
    });
  }

  // 6. Hydration check-in — strictly within waking hours, respecting reminder interval, and stops completely once daily goal is reached
  const withinWaking =
    ctx.wakingHoursStart && ctx.wakingHoursEnd
      ? isWithinWakingHours(ctx.nowHHMM, ctx.wakingHoursStart, ctx.wakingHoursEnd)
      : true;
  if (
    ctx.hydrationEnabled &&
    withinWaking &&
    ctx.hydrationIntervalDue !== false &&
    ctx.hydrationMlToday < ctx.hydrationGoalMl
  ) {
    pool.push({
      key: 'cat:hydration',
      category: 'hydration',
      title: 'Hydration Reminder',
      message: 'Meow! Time for some water, starlight — have you had a sip yet?',
      actionLabel: 'Open Hydration',
      actionRoute: '/observatory',
    });
  }

  // 7. Scheduled workout today
  if (ctx.workoutsEnabled !== false && ctx.scheduledWorkoutTodayTitle && (ctx.workoutsCompletedToday ?? 0) === 0) {
    pool.push({
      key: 'cat:workout',
      category: 'workout',
      title: 'Sanctuary Workout',
      message: `"${ctx.scheduledWorkoutTodayTitle}" is scheduled in The Sanctuary today.`,
      actionLabel: 'Open Sanctuary',
      actionRoute: '/sanctuary',
    });
  }

  // 8. Finance: savings milestone or allowance exceeded alert
  if (ctx.financeEnabled) {
    if (ctx.nearSavingsGoal && ctx.nearSavingsGoal.percent >= 75 && ctx.nearSavingsGoal.percent < 100) {
      pool.push({
        key: `cat:savings:${ctx.nearSavingsGoal.title}`,
        category: 'finance',
        title: 'Treasury Savings Milestone',
        message: `You’re ${ctx.nearSavingsGoal.percent}% of the way to "${ctx.nearSavingsGoal.title}"!`,
        actionLabel: 'Open Treasury',
        actionRoute: '/treasury',
      });
    } else if ((ctx.dailyAllowanceExceededBy ?? 0) > 0) {
      pool.push({
        key: 'cat:budget-exceeded',
        category: 'finance',
        title: 'Daily Allowance Notice',
        message: `Today’s Treasury spending is gently above your daily allowance — review when convenient.`,
        actionLabel: 'Open Treasury',
        actionRoute: '/treasury',
      });
    }
  }

  // 9. Today's tasks
  if (ctx.almanacEnabled && ctx.openTasksTodayCount > 0) {
    pool.push({
      key: 'cat:tasks',
      category: 'task',
      title: 'Daily Tasks Waiting',
      message: `You have ${ctx.openTasksTodayCount} ${ctx.openTasksTodayCount === 1 ? 'task' : 'tasks'} waiting today in The Almanac.`,
      actionLabel: 'View Almanac',
      actionRoute: '/almanac',
      taskId: ctx.openTasksTodayCount === 1 ? ctx.firstTaskToday?.id : undefined,
    });
  }

  // 10. Active daily habits
  if (ctx.habitsEnabled !== false && (ctx.uncompletedHabitsCount ?? 0) > 0) {
    const hCount = ctx.uncompletedHabitsCount ?? 0;
    pool.push({
      key: 'cat:habits',
      category: 'habit',
      title: 'Daily Habit Rhythm',
      message: `${hCount} gentle ${hCount === 1 ? 'habit awaits' : 'habits await'} today’s checkmark.`,
      actionLabel: 'Open Habits',
      actionRoute: '/almanac',
    });
  }

  // 11. Gentle daily steps / movement nudge — stops once daily step goal is reached
  const stepGoal = ctx.stepsGoalDaily ?? 8000;
  if (
    ctx.stepsEnabled !== false &&
    withinWaking &&
    (ctx.stepsToday ?? 0) < stepGoal
  ) {
    pool.push({
      key: 'cat:steps',
      category: 'steps',
      title: 'Gentle Movement Nudge',
      message:
        (ctx.stepsToday ?? 0) === 0
          ? 'No footsteps logged yet today — even a short walk counts!'
          : `You’re at ${(ctx.stepsToday ?? 0).toLocaleString()} steps today — a gentle stretch or stroll awaits.`,
      actionLabel: 'Open Steps',
      actionRoute: '/observatory',
    });
  }

  // 11. Study reminder
  if (ctx.studyEnabled && ctx.studyMinToday === 0) {
    pool.push({
      key: 'cat:study',
      category: 'study',
      title: 'Academy Study Reminder',
      message: 'Your little study session is waiting for you in The Academy.',
      actionLabel: 'Open Study Desk',
      actionRoute: '/academy',
    });
  }

  // 12. Reading goal reminder
  if (ctx.readingEnabled && ctx.readingPagesToday === 0) {
    pool.push({
      key: 'cat:reading',
      category: 'reading',
      title: 'Athenaeum Reading Goal',
      message: "Don’t forget your reading goal — even five quiet pages count.",
      actionLabel: 'Visit Athenaeum',
      actionRoute: '/athenaeum',
    });
  }

  // 13. Gentle evening stretch / wind down
  pool.push({
    key: 'cat:stretch',
    category: 'workout',
    title: 'Gentle Stretch Break',
    message: 'Time for a little stretch, perhaps?',
    actionLabel: 'Open Sanctuary',
    actionRoute: '/sanctuary',
  });

  const hour = Number(ctx.nowHHMM.split(':')[0] || 12);
  if (hour >= 20 || hour < 5) {
    pool.push({
      key: 'cat:rest',
      category: 'rest',
      title: 'Evening Wind Down',
      message: 'Time to wind down and rest beneath a quiet sky.',
      actionLabel: 'Open Scriptorium',
      actionRoute: '/scriptorium',
    });
  }

  const unsuppressed = pool.filter((c) => !ctx.suppressedKeys.has(c.key));
  if (unsuppressed.length === 0) return null;

  const chosen = unsuppressed[0];
  // Bundle count hint cleanly to avoid firing back-to-back notifications
  const additionalCount = unsuppressed.length - 1;
  if (additionalCount >= 2 && chosen.category !== 'general' && chosen.category !== 'event') {
    return {
      ...chosen,
      message: `${chosen.message} (+${additionalCount} more gentle reminders waiting in your Notification Centre.)`,
    };
  }
  return chosen;
}
