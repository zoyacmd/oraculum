import assert from 'node:assert/strict';
import {
  computeHydrationSummary,
  computeMonthlyHydration,
  computeStepsSummary,
  computeStepsTrend,
  computeWeeklyHydration,
  filterSideQuestsForSchedule,
  isPastCurfew,
  xpForLevel,
} from '../oraculumMath.ts';
import type { ActivityLog, HydrationLog, SchedulePreferences } from '../../types/models.ts';

// 1. Hydration calculations & local-date reset behavior
const logs: HydrationLog[] = [
  { id: 'h1', date: '2026-12-15', amountMl: 1800, createdAt: '2026-12-15T14:00:00Z', updatedAt: '2026-12-15T14:00:00Z' },
  { id: 'h2', date: '2026-12-16', amountMl: 250, createdAt: '2026-12-16T08:00:00Z', updatedAt: '2026-12-16T08:00:00Z' },
  { id: 'h3', date: '2026-12-16', amountMl: 500, createdAt: '2026-12-16T11:00:00Z', updatedAt: '2026-12-16T11:00:00Z' },
  { id: 'h4', date: '2026-12-16', amountMl: 1250, createdAt: '2026-12-16T15:00:00Z', updatedAt: '2026-12-16T15:00:00Z' },
];

const summaryToday = computeHydrationSummary(logs, 2000, '2026-12-16');
assert.equal(summaryToday.totalMl, 2000);
assert.equal(summaryToday.remainingMl, 0);
assert.equal(summaryToday.percentCompleted, 100);
assert.equal(summaryToday.goalReached, true);
assert.equal(summaryToday.entries.length, 3);

// Next local calendar day resets daily display to 0 without deleting 2026-12-16 or 2026-12-15
const summaryNextDay = computeHydrationSummary(logs, 2000, '2026-12-17');
assert.equal(summaryNextDay.totalMl, 0);
assert.equal(summaryNextDay.remainingMl, 2000);
assert.equal(summaryNextDay.goalReached, false);

const week = computeWeeklyHydration(logs, 2000, new Date('2026-12-16T12:00:00'));
assert.equal(week.length, 7);
assert.equal(week[5].totalMl, 1800);
assert.equal(week[6].totalMl, 2000);

const monthHyd = computeMonthlyHydration(logs, 2000, new Date('2026-12-16T12:00:00'));
assert.equal(monthHyd.length, 30);
assert.equal(monthHyd[28].totalMl, 1800);
assert.equal(monthHyd[29].totalMl, 2000);

// 1b. Honest empty-state & logged daily steps math + 7d/30d trends
const emptySteps = computeStepsSummary([], 8000, '2026-12-16');
assert.equal(emptySteps.totalSteps, 0);
assert.equal(emptySteps.remainingSteps, 8000);
assert.equal(emptySteps.goalReached, false);

const stepLogs: ActivityLog[] = [
  {
    id: 'st1',
    date: '2026-12-15',
    steps: 4200,
    sleepHours: 0,
    createdAt: '2026-12-15T18:00:00Z',
    updatedAt: '2026-12-15T18:00:00Z',
  },
  {
    id: 'st2',
    date: '2026-12-16',
    steps: 3500,
    sleepHours: 0,
    createdAt: '2026-12-16T09:00:00Z',
    updatedAt: '2026-12-16T09:00:00Z',
  },
  {
    id: 'st3',
    date: '2026-12-16',
    steps: 5000,
    sleepHours: 0,
    createdAt: '2026-12-16T17:00:00Z',
    updatedAt: '2026-12-16T17:00:00Z',
  },
];

const stepsToday = computeStepsSummary(stepLogs, 8000, '2026-12-16');
assert.equal(stepsToday.totalSteps, 8500);
assert.equal(stepsToday.remainingSteps, 0);
assert.equal(stepsToday.goalReached, true);

const stepsNextDay = computeStepsSummary(stepLogs, 8000, '2026-12-17');
assert.equal(stepsNextDay.totalSteps, 0);
assert.equal(stepsNextDay.goalReached, false);

const stepsWeek = computeStepsTrend(stepLogs, 8000, 7, new Date('2026-12-16T12:00:00'));
assert.equal(stepsWeek.length, 7);
assert.equal(stepsWeek[5].steps, 4200);
assert.equal(stepsWeek[6].steps, 8500);

const stepsMonth = computeStepsTrend(stepLogs, 8000, 30, new Date('2026-12-16T12:00:00'));
assert.equal(stepsMonth.length, 30);
assert.equal(stepsMonth[29].steps, 8500);

// 2. Guild curfew & XP level formulas
const schedule: SchedulePreferences = {
  universityStart: '09:00',
  universityEnd: '16:00',
  workStart: '',
  workEnd: '',
  curfewTime: '19:00',
  curfewEnabled: true,
  restDays: ['Sunday'],
  availableEquipment: ['Bodyweight only'],
  dailySideQuestLimit: 3,
};

assert.equal(isPastCurfew(schedule, new Date('2026-12-16T15:00:00')), false);
assert.equal(isPastCurfew(schedule, new Date('2026-12-16T19:30:00')), true);

const afterCurfewQuests = filterSideQuestsForSchedule({
  schedule,
  now: new Date('2026-12-16T20:00:00'),
});
assert.ok(afterCurfewQuests.length > 0);
assert.ok(
  afterCurfewQuests.every((q) => q.indoor && !q.requiresDaylight && q.category !== 'Social'),
  'After curfew, only indoor-safe non-daylight quests should be suggested'
);

assert.equal(xpForLevel(1), 100);
assert.equal(xpForLevel(2), 150);

console.log('All Hydration and Guild unit tests passed.');
