import { db } from '../db';
import { buildDefaultProfile, nowIso } from '../seed';
import type { UserProfile } from '../../types/models';

export const profileRepository = {
  async getProfile(): Promise<UserProfile> {
    const found = await db.profiles.get('primary');
    if (found) return found;
    const created = buildDefaultProfile();
    await db.profiles.put(created);
    return created;
  },

  async updateProfile(patch: Partial<Omit<UserProfile, 'id' | 'createdAt'>>): Promise<UserProfile> {
    const current = await this.getProfile();
    const updated: UserProfile = {
      ...current,
      ...patch,
      id: 'primary',
      updatedAt: nowIso(),
    };
    await db.profiles.put(updated);
    return updated;
  },
};
