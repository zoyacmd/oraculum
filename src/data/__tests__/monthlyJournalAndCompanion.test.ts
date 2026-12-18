import assert from 'node:assert/strict';
import {
  buildMonthDateKeys,
  computeUnlockedMonthIndices,
  getDaysInCalendarMonth,
  getNextMonthToUnlock,
  isLeapYear,
  stepDateKey,
} from '../monthlyJournalMath.ts';
import { isWithinQuietHours, isWithinWakingHours, selectNextCatReminder } from '../companionRules.ts';
import { classifyBookGenreShelf, INITIAL_TBR_BOOKS } from '../tbrSeed.ts';

// 1. Exact month & leap-year day counts
assert.equal(isLeapYear(2024), true);
assert.equal(isLeapYear(2026), false);
assert.equal(isLeapYear(1900), false);
assert.equal(isLeapYear(2000), true);

const expectedNonLeap = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
for (let m = 0; m < 12; m += 1) {
  assert.equal(getDaysInCalendarMonth(2026, m), expectedNonLeap[m]);
}
assert.equal(getDaysInCalendarMonth(2024, 1), 29); // Feb leap year
assert.equal(buildMonthDateKeys(2024, 1).length, 29);
assert.equal(buildMonthDateKeys(2026, 11).length, 31);

assert.equal(stepDateKey('2026-01-31', 1), '2026-02-01');
assert.equal(stepDateKey('2024-02-28', 1), '2024-02-29');
assert.equal(stepDateKey('2026-03-01', -1), '2026-02-28');
assert.equal(stepDateKey('2026-12-31', 1), '2027-01-01');

// 2. Quiet hours (midnight wrapping + same-day)
assert.equal(isWithinQuietHours('23:15', '22:00', '07:30'), true);
assert.equal(isWithinQuietHours('06:45', '22:00', '07:30'), true);
assert.equal(isWithinQuietHours('14:00', '22:00', '07:30'), false);
assert.equal(isWithinQuietHours('10:30', '09:00', '12:00'), true);
assert.equal(isWithinQuietHours('13:00', '09:00', '12:00'), false);

// Waking hours gating
assert.equal(isWithinWakingHours('08:00', '07:30', '22:00'), true);
assert.equal(isWithinWakingHours('06:30', '07:30', '22:00'), false);
assert.equal(isWithinWakingHours('23:00', '07:30', '22:00'), false);

// 3. Cat companion central reminder selection across all categories & anti-spam bundling
const baseCtx = {
  enabled: true,
  quietHoursEnabled: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:30',
  nowHHMM: '15:00',
  isWritingOrStudying: false,
  hydrationMlToday: 500,
  hydrationGoalMl: 2000,
  hydrationEnabled: true,
  stepsToday: 8000,
  stepsGoalDaily: 8000,
  stepsEnabled: true,
  studyMinToday: 0,
  studyEnabled: true,
  activeStudyMinutes: 0,
  openTasksTodayCount: 2,
  firstTaskToday: { id: 't1', title: 'Review lecture notes' },
  overdueTasksCount: 0,
  uncompletedHabitsCount: 1,
  habitsEnabled: true,
  almanacEnabled: true,
  readingPagesToday: 0,
  readingEnabled: true,
  scheduledWorkoutTodayTitle: null as string | null,
  workoutsEnabled: true,
  workoutsCompletedToday: 0,
  financeEnabled: false,
  dailyAllowanceExceededBy: 0,
  nearSavingsGoal: null as { title: string; percent: number } | null,
  unreadCentralNotification: null as { id: string; title: string; message: string; actionRoute?: string } | null,
  upcomingEvent: null as { id: string; title: string; minutesUntil: number } | null,
  customReminders: [] as string[],
  suppressedKeys: new Set<string>(),
};

// Hydration priority + anti-spam summary hint when additional reminders wait
const hydRes = selectNextCatReminder(baseCtx);
assert.equal(hydRes?.key, 'cat:hydration');
assert.ok(hydRes?.message.includes('more gentle reminders'));

// Suppress while writing/studying or quiet hours
assert.equal(selectNextCatReminder({ ...baseCtx, isWritingOrStudying: true }), null);
assert.equal(selectNextCatReminder({ ...baseCtx, nowHHMM: '23:30' }), null);

// Upcoming calendar event overrides daily nudges
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    upcomingEvent: { id: 'ev1', title: 'Calculus Seminar', minutesUntil: 15 },
  })?.category,
  'event'
);

// Unread central notification surfaced by cat
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    unreadCentralNotification: {
      id: 'n1',
      title: 'Quest Milestone',
      message: 'Level 3 reached!',
      actionRoute: '/guild',
    },
  })?.notificationId,
  'n1'
);

// Study break reminder when studying >= 25m
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    activeStudyMinutes: 28,
    hydrationMlToday: 2000,
  })?.category,
  'break'
);

// Overdue task, workout, savings milestone, budget alert, habit checks
assert.equal(
  selectNextCatReminder({ ...baseCtx, overdueTasksCount: 3 })?.category,
  'overdue_task'
);
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    hydrationMlToday: 2000,
    scheduledWorkoutTodayTitle: 'Upper Body',
  })?.category,
  'workout'
);
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    hydrationMlToday: 2000,
    financeEnabled: true,
    nearSavingsGoal: { title: 'Bookshelf Fund', percent: 82 },
  })?.category,
  'finance'
);
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    hydrationMlToday: 2000,
    financeEnabled: true,
    dailyAllowanceExceededBy: 120,
  })?.key,
  'cat:budget-exceeded'
);
assert.equal(
  selectNextCatReminder({
    ...baseCtx,
    suppressedKeys: new Set(['cat:hydration']),
  })?.key,
  'cat:tasks'
);
assert.equal(
  selectNextCatReminder({ ...baseCtx, customReminders: ['Stretch legs after lecture!'] })?.title,
  'Custom Familiar Note'
);

// Stop hydration prompts once daily goal is met, outside waking hours, or interval not due
assert.notEqual(
  selectNextCatReminder({
    ...baseCtx,
    hydrationMlToday: 2000,
    hydrationGoalMl: 2000,
  })?.key,
  'cat:hydration'
);
assert.notEqual(
  selectNextCatReminder({
    ...baseCtx,
    hydrationIntervalDue: false,
  })?.key,
  'cat:hydration'
);
assert.notEqual(
  selectNextCatReminder({
    ...baseCtx,
    nowHHMM: '06:30',
    wakingHoursStart: '07:30',
    wakingHoursEnd: '22:00',
  })?.key,
  'cat:hydration'
);

// Gentle steps movement nudge when daily steps goal unmet and stops once goal met
const stepsNudge = selectNextCatReminder({
  ...baseCtx,
  hydrationMlToday: 2000,
  openTasksTodayCount: 0,
  firstTaskToday: null,
  uncompletedHabitsCount: 0,
  studyMinToday: 30,
  stepsEnabled: true,
  stepsToday: 1200,
  stepsGoalDaily: 8000,
});
assert.equal(stepsNudge?.key, 'cat:steps');
assert.equal(stepsNudge?.category, 'steps');

assert.notEqual(
  selectNextCatReminder({
    ...baseCtx,
    hydrationMlToday: 2000,
    openTasksTodayCount: 0,
    firstTaskToday: null,
    uncompletedHabitsCount: 0,
    studyMinToday: 30,
    stepsEnabled: true,
    stepsToday: 8500,
    stepsGoalDaily: 8000,
  })?.key,
  'cat:steps'
);

// 4. Monthly volume unlock math (January initial + saved entry month preservation + + Add Month)
assert.deepEqual(computeUnlockedMonthIndices(2026, [], []), [0]);
assert.equal(getNextMonthToUnlock([0]), 1); // Feb
assert.deepEqual(computeUnlockedMonthIndices(2026, ['2026-04-12'], ['2026-02']), [0, 1, 3]);
assert.equal(getNextMonthToUnlock([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), null);

// 5. All TBR books classify cleanly into genre shelves without duplication
const seenIds = new Set<string>();
for (const entry of INITIAL_TBR_BOOKS) {
  assert.equal(seenIds.has(entry.id), false);
  seenIds.add(entry.id);
  const shelf = classifyBookGenreShelf(entry);
  assert.ok(shelf.length > 0);
}

console.log('All Monthly Journal, Month Unlock, Central Black Cat & Genre Classification tests passed.');
