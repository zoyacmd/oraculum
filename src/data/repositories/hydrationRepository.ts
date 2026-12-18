import { db } from '../db';
import { createId, nowIso } from '../seed';
import { getLocalDateKey } from '../treasuryCalculations';
import {
  computeHydrationSummary,
  computeMonthlyHydration,
  computeWeeklyHydration,
  type HydrationDaySummary,
  type HydrationWeekPoint,
} from '../oraculumMath';
import { settingsRepository } from './settingsRepository';
import { guildRepository } from './guildRepository';
import type { HydrationLog } from '../../types/models';

export { computeHydrationSummary, computeMonthlyHydration, computeWeeklyHydration };
export type { HydrationDaySummary, HydrationWeekPoint };

export const hydrationRepository = {
  async getDailyTargetMl(): Promise<number> {
    const settings = await settingsRepository.getSettings();
    return settings.hydrationGoalMl ?? 2000;
  },

  async setDailyTargetMl(targetMl: number): Promise<number> {
    const clamped = Math.max(250, Math.min(8000, Math.round(targetMl)));
    await settingsRepository.updateSettings({ hydrationGoalMl: clamped });
    return clamped;
  },

  async listAllLogs(): Promise<HydrationLog[]> {
    return db.hydrationLogs.toArray();
  },

  async getSummaryForDate(dateKey: string = getLocalDateKey()): Promise<{
    today: HydrationDaySummary;
    week: HydrationWeekPoint[];
    month: HydrationWeekPoint[];
  }> {
    const [allLogs, targetMl] = await Promise.all([
      db.hydrationLogs.toArray(),
      this.getDailyTargetMl(),
    ]);
    return {
      today: computeHydrationSummary(allLogs, targetMl, dateKey),
      week: computeWeeklyHydration(allLogs, targetMl),
      month: computeMonthlyHydration(allLogs, targetMl),
    };
  },

  async addIntake(
    amountMl: number,
    dateKey: string = getLocalDateKey(),
    note?: string
  ): Promise<{
    entry: HydrationLog;
    today: HydrationDaySummary;
    xpAwarded: boolean;
  }> {
    const safeAmount = Math.round(amountMl);
    if (!Number.isFinite(safeAmount) || safeAmount <= 0 || safeAmount > 5000) {
      throw new Error('Enter a water amount between 1 and 5000 ml.');
    }

    const ts = nowIso();
    const entry: HydrationLog = {
      id: createId('hyd'),
      date: dateKey,
      amountMl: safeAmount,
      note: note?.trim() || undefined,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.hydrationLogs.put(entry);

    const [allLogs, targetMl] = await Promise.all([
      db.hydrationLogs.toArray(),
      this.getDailyTargetMl(),
    ]);
    const today = computeHydrationSummary(allLogs, targetMl, dateKey);

    let xpAwarded = false;
    if (today.goalReached) {
      const res = await guildRepository.awardXp({
        amount: 25,
        source: 'Daily Hydration Goal',
        realm: 'sanctuary',
        note: `Reached ${today.targetMl} ml on ${dateKey}`,
        dedupeKey: `hydration-goal:${dateKey}`,
      });
      xpAwarded = res.awarded;
      await guildRepository.unlockAchievement('hydration-goal');
    }

    return { entry, today, xpAwarded };
  },

  async undoLastIntake(dateKey: string = getLocalDateKey()): Promise<HydrationLog | null> {
    const logs = await db.hydrationLogs.where('date').equals(dateKey).toArray();
    if (logs.length === 0) return null;
    logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const latest = logs[0];
    await db.hydrationLogs.delete(latest.id);
    return latest;
  },

  async deleteIntake(id: string): Promise<void> {
    await db.hydrationLogs.delete(id);
  },
};
