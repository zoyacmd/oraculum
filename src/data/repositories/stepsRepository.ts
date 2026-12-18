import { db } from '../db';
import { createId, nowIso } from '../seed';
import { getLocalDateKey } from '../treasuryCalculations';
import {
  computeStepsSummary,
  computeStepsTrend,
  type StepsDaySummary,
  type StepsTrendPoint,
} from '../oraculumMath';
import { settingsRepository } from './settingsRepository';
import { guildRepository } from './guildRepository';
import type { ActivityLog } from '../../types/models';

export { computeStepsSummary, computeStepsTrend };
export type { StepsDaySummary, StepsTrendPoint };

export const stepsRepository = {
  async getDailyTargetSteps(): Promise<number> {
    const settings = await settingsRepository.getSettings();
    return settings.stepsGoalDaily ?? 8000;
  },

  async setDailyTargetSteps(targetSteps: number): Promise<number> {
    const clamped = Math.max(500, Math.min(100000, Math.round(targetSteps)));
    await settingsRepository.updateSettings({ stepsGoalDaily: clamped });
    return clamped;
  },

  async listAllLogs(): Promise<ActivityLog[]> {
    const rows = await db.activityLogs.toArray();
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  async getSummaryForDate(dateKey: string = getLocalDateKey()): Promise<{
    today: StepsDaySummary;
    week: StepsTrendPoint[];
    month: StepsTrendPoint[];
    recentEntries: ActivityLog[];
  }> {
    const [allLogs, targetSteps] = await Promise.all([
      this.listAllLogs(),
      this.getDailyTargetSteps(),
    ]);
    return {
      today: computeStepsSummary(allLogs, targetSteps, dateKey),
      week: computeStepsTrend(allLogs, targetSteps, 7),
      month: computeStepsTrend(allLogs, targetSteps, 30),
      recentEntries: allLogs.filter((l) => l.steps > 0).slice(0, 12),
    };
  },

  async addSteps(
    steps: number,
    dateKey: string = getLocalDateKey(),
    options?: { distanceKm?: number; durationMin?: number; notes?: string }
  ): Promise<{
    entry: ActivityLog;
    today: StepsDaySummary;
    xpAwarded: boolean;
  }> {
    const safeSteps = Math.round(steps);
    if (!Number.isFinite(safeSteps) || safeSteps <= 0 || safeSteps > 100000) {
      throw new Error('Enter a step count between 1 and 100,000.');
    }

    const ts = nowIso();
    const estimatedKm =
      options?.distanceKm !== undefined
        ? Math.max(0, options.distanceKm)
        : Math.round((safeSteps * 0.00075) * 100) / 100;
    const entry: ActivityLog = {
      id: createId('step'),
      date: dateKey,
      steps: safeSteps,
      distanceKm: estimatedKm,
      durationMin: options?.durationMin ?? Math.max(1, Math.round(safeSteps / 100)),
      notes: options?.notes?.trim() || '',
      createdAt: ts,
      updatedAt: ts,
    };
    await db.activityLogs.put(entry);

    const [allLogs, targetSteps] = await Promise.all([
      db.activityLogs.toArray(),
      this.getDailyTargetSteps(),
    ]);
    const today = computeStepsSummary(allLogs, targetSteps, dateKey);

    let xpAwarded = false;
    if (today.goalReached) {
      const res = await guildRepository.awardXp({
        amount: 25,
        source: 'Daily Steps Goal',
        realm: 'sanctuary',
        note: `Reached ${today.targetSteps.toLocaleString()} steps on ${dateKey}`,
        dedupeKey: `steps-goal:${dateKey}`,
      });
      xpAwarded = res.awarded;
    }

    return { entry, today, xpAwarded };
  },

  async undoLastEntry(dateKey: string = getLocalDateKey()): Promise<ActivityLog | null> {
    const logs = (await db.activityLogs.toArray()).filter(
      (l) => l.date === dateKey && l.steps > 0
    );
    if (logs.length === 0) return null;
    logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const latest = logs[0];
    await db.activityLogs.delete(latest.id);
    return latest;
  },

  async deleteEntry(id: string): Promise<void> {
    await db.activityLogs.delete(id);
  },
};
