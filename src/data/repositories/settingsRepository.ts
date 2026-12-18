import { db } from '../db';
import { buildDefaultSettings, nowIso } from '../seed';
import type { UserSettings } from '../../types/models';

export const settingsRepository = {
  async getSettings(): Promise<UserSettings> {
    const found = await db.settings.get('primary');
    if (found) return found;
    const created = buildDefaultSettings();
    await db.settings.put(created);
    return created;
  },

  async updateSettings(patch: Partial<Omit<UserSettings, 'id' | 'createdAt'>>): Promise<UserSettings> {
    const current = await this.getSettings();
    const updated: UserSettings = {
      ...current,
      ...patch,
      units: patch.units ? { ...current.units, ...patch.units } : current.units,
      schedule: patch.schedule ? { ...current.schedule, ...patch.schedule } : current.schedule,
      notifications: patch.notifications
        ? { ...current.notifications, ...patch.notifications }
        : current.notifications,
      privacy: patch.privacy ? { ...current.privacy, ...patch.privacy } : current.privacy,
      id: 'primary',
      updatedAt: nowIso(),
    };
    await db.settings.put(updated);
    return updated;
  },
};
