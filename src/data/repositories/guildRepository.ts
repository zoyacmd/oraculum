import { db } from '../db';
import { createId, nowIso } from '../seed';
import {
  SIDE_QUEST_LIBRARY,
  filterSideQuestsForSchedule,
  getSpendableXp,
  isPastCurfew,
  xpForLevel,
  type SideQuestTemplate,
} from '../oraculumMath';
import { profileRepository } from './profileRepository';
import { broadcastCelebration } from '../companionBridge';
import type {
  AchievementItem,
  MasteryPath,
  QuestItem,
  RealmId,
  RewardItem,
  SchedulePreferences,
  SideQuestHistoryItem,
  UserProfile,
  XpHistoryEntry,
} from '../../types/models';

export {
  SIDE_QUEST_LIBRARY,
  filterSideQuestsForSchedule,
  getSpendableXp,
  isPastCurfew,
  xpForLevel,
};
export type { SideQuestTemplate };

const STARTER_MASTERY_PATHS: Array<Omit<MasteryPath, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    name: 'Physical',
    group: 'physical',
    description: 'Strength, mobility, endurance, and steady care for the body.',
    skills: [
      { id: 'sk_strength', name: 'Strength', xp: 20, targetXp: 100, notes: '' },
      { id: 'sk_mobility', name: 'Mobility', xp: 15, targetXp: 100, notes: '' },
      { id: 'sk_endurance', name: 'Endurance', xp: 10, targetXp: 100, notes: '' },
      { id: 'sk_coordination', name: 'Coordination', xp: 10, targetXp: 100, notes: '' },
    ],
  },
  {
    name: 'Intellectual',
    group: 'intellectual',
    description: 'Curiosity, deep reading, study, and thoughtful problem solving.',
    skills: [
      { id: 'sk_learning', name: 'Learning', xp: 25, targetXp: 100, notes: '' },
      { id: 'sk_reading', name: 'Reading', xp: 20, targetXp: 100, notes: '' },
      { id: 'sk_research', name: 'Research', xp: 15, targetXp: 100, notes: '' },
      { id: 'sk_problem_solving', name: 'Problem Solving', xp: 15, targetXp: 100, notes: '' },
    ],
  },
  {
    name: 'Creative',
    group: 'creative',
    description: 'Writing, visual craft, exploration, and imaginative play.',
    skills: [
      { id: 'sk_art', name: 'Art', xp: 15, targetXp: 100, notes: '' },
      { id: 'sk_writing', name: 'Writing', xp: 25, targetXp: 100, notes: '' },
      { id: 'sk_design', name: 'Design', xp: 15, targetXp: 100, notes: '' },
      { id: 'sk_exploration', name: 'Exploration', xp: 15, targetXp: 100, notes: '' },
    ],
  },
  {
    name: 'Personal',
    group: 'personal',
    description: 'Gentle discipline, reflection, organisation, and self-care.',
    skills: [
      { id: 'sk_discipline', name: 'Discipline', xp: 20, targetXp: 100, notes: '' },
      { id: 'sk_reflection', name: 'Reflection', xp: 25, targetXp: 100, notes: '' },
      { id: 'sk_organisation', name: 'Organisation', xp: 20, targetXp: 100, notes: '' },
      { id: 'sk_self_care', name: 'Self-Care', xp: 20, targetXp: 100, notes: '' },
    ],
  },
];

const STARTER_ACHIEVEMENTS: Array<Omit<AchievementItem, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    key: 'first-journal',
    title: 'Ink Upon Moonlit Paper',
    description: 'Save your first journal entry in The Scriptorium.',
    category: 'creative',
    xpBonus: 30,
    unlocked: false,
  },
  {
    key: 'first-workout',
    title: 'Strength in Motion',
    description: 'Complete your first logged workout in The Sanctuary.',
    category: 'physical',
    xpBonus: 35,
    unlocked: false,
  },
  {
    key: 'hydration-goal',
    title: 'Silver Chalice Filled',
    description: 'Reach your daily hydration goal in The Observatory or Sanctuary.',
    category: 'consistency',
    xpBonus: 20,
    unlocked: false,
  },
  {
    key: 'read-100-pages',
    title: 'Keeper of Pages',
    description: 'Read 100 cumulative pages across books in The Athenaeum.',
    category: 'reading',
    xpBonus: 40,
    unlocked: false,
  },
  {
    key: 'five-study-sessions',
    title: 'Lantern of the Scholar',
    description: 'Log five focused study sessions in The Academy.',
    category: 'academic',
    xpBonus: 40,
    unlocked: false,
  },
  {
    key: 'first-side-quest',
    title: 'Wandering Curiosity',
    description: 'Complete an optional Side Quest from The Guild or Observatory.',
    category: 'exploration',
    xpBonus: 25,
    unlocked: false,
  },
  {
    key: 'first-project',
    title: 'Architect of Milestones',
    description: 'Mark a personal or academic project completed in The Academy.',
    category: 'personal',
    xpBonus: 45,
    unlocked: false,
  },
];

const STARTER_REWARDS: Array<Omit<RewardItem, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    title: 'Guilt-Free Cozy Movie Night',
    description: 'Curl up with a favourite film and warm drink.',
    xpCost: 80,
    redeemedCount: 0,
  },
  {
    title: 'Pick Out a New Book',
    description: 'Add a wished-for volume to your personal shelf.',
    xpCost: 150,
    redeemedCount: 0,
  },
  {
    title: 'Unplugged Hobby Afternoon',
    description: 'Two uninterrupted hours for sketching, music, or craft.',
    xpCost: 100,
    redeemedCount: 0,
  },
  {
    title: 'Favourite Cafe Treat',
    description: 'A small celebratory snack or warm drink.',
    xpCost: 60,
    redeemedCount: 0,
  },
];

let guildSeedPromise: Promise<void> | null = null;

export const guildRepository = {
  async seedGuildDefaults(): Promise<void> {
    if (guildSeedPromise) return guildSeedPromise;
    guildSeedPromise = (async () => {
      const ts = nowIso();
      const [pathCount, achCount, rewardCount] = await Promise.all([
        db.masteryPaths.count(),
        db.achievements.count(),
        db.rewards.count(),
      ]);

      if (pathCount === 0) {
        await db.masteryPaths.bulkPut(
          STARTER_MASTERY_PATHS.map((p) => ({
            ...p,
            id: `mpath_${p.group}`,
            createdAt: ts,
            updatedAt: ts,
          }))
        );
      }

      if (achCount === 0) {
        await db.achievements.bulkPut(
          STARTER_ACHIEVEMENTS.map((a) => ({
            ...a,
            id: `ach_${a.key}`,
            createdAt: ts,
            updatedAt: ts,
          }))
        );
      }

      if (rewardCount === 0) {
        await db.rewards.bulkPut(
          STARTER_REWARDS.map((r, idx) => ({
            ...r,
            id: `rew_starter_${idx + 1}`,
            createdAt: ts,
            updatedAt: ts,
          }))
        );
      }
    })();
    try {
      await guildSeedPromise;
    } finally {
      guildSeedPromise = null;
    }
  },

  async awardXp(input: {
    amount: number;
    source: string;
    realm: RealmId;
    note?: string;
    dedupeKey?: string;
  }): Promise<{ awarded: boolean; leveledUp: boolean; profile: UserProfile }> {
    const safeAmount = Math.max(0, Math.round(input.amount));
    const currentProfile = await profileRepository.getProfile();
    if (safeAmount <= 0) {
      return { awarded: false, leveledUp: false, profile: currentProfile };
    }

    if (input.dedupeKey) {
      const existing = await db.xpHistory
        .filter((e) => e.dedupeKey === input.dedupeKey)
        .first();
      if (existing) {
        return { awarded: false, leveledUp: false, profile: currentProfile };
      }
    }

    const ts = nowIso();
    const entry: XpHistoryEntry = {
      id: createId('xp'),
      amount: safeAmount,
      source: input.source,
      realm: input.realm,
      note: input.note ?? '',
      awardedAt: ts,
      dedupeKey: input.dedupeKey,
      createdAt: ts,
      updatedAt: ts,
    };

    let level = currentProfile.level;
    let currentXp = currentProfile.currentXp + safeAmount;
    const totalXp = currentProfile.totalXp + safeAmount;
    let xpToNextLevel = currentProfile.xpToNextLevel || xpForLevel(level);
    let leveledUp = false;

    while (currentXp >= xpToNextLevel) {
      currentXp -= xpToNextLevel;
      level += 1;
      xpToNextLevel = xpForLevel(level);
      leveledUp = true;
    }

    await db.xpHistory.put(entry);
    const updatedProfile = await profileRepository.updateProfile({
      level,
      currentXp,
      totalXp,
      xpToNextLevel,
    });

    if (leveledUp) {
      broadcastCelebration('level-up', `Level ${level}!`);
    }

    return { awarded: true, leveledUp, profile: updatedProfile };
  },

  async unlockAchievement(key: string): Promise<AchievementItem | null> {
    await this.seedGuildDefaults();
    const ach = await db.achievements.where('key').equals(key).first();
    if (!ach || ach.unlocked) return ach ?? null;
    const ts = nowIso();
    const updated: AchievementItem = {
      ...ach,
      unlocked: true,
      unlockedAt: ts,
      updatedAt: ts,
    };
    await db.achievements.put(updated);
    broadcastCelebration('achievement-unlocked', updated.title);
    if (ach.xpBonus > 0) {
      await this.awardXp({
        amount: ach.xpBonus,
        source: `Achievement: ${ach.title}`,
        realm: 'guild',
        note: ach.description,
        dedupeKey: `ach:${key}`,
      });
    }
    return updated;
  },

  async listQuests(): Promise<QuestItem[]> {
    const items = await db.quests.toArray();
    return items.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  },

  async addQuest(
    input: Omit<QuestItem, 'id' | 'createdAt' | 'updatedAt' | 'completed' | 'completedAt'>
  ): Promise<QuestItem> {
    const ts = nowIso();
    const quest: QuestItem = {
      ...input,
      id: createId('quest'),
      completed: false,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.quests.put(quest);
    return quest;
  },

  async updateQuest(id: string, patch: Partial<QuestItem>): Promise<QuestItem | null> {
    const existing = await db.quests.get(id);
    if (!existing) return null;
    const updated: QuestItem = {
      ...existing,
      ...patch,
      updatedAt: nowIso(),
    };
    await db.quests.put(updated);
    return updated;
  },

  async toggleQuestComplete(id: string): Promise<{ quest: QuestItem | null; xpAwarded: boolean }> {
    const existing = await db.quests.get(id);
    if (!existing) return { quest: null, xpAwarded: false };
    const nextCompleted = !existing.completed;
    const ts = nowIso();
    const updated: QuestItem = {
      ...existing,
      completed: nextCompleted,
      completedAt: nextCompleted ? ts : undefined,
      updatedAt: ts,
    };
    await db.quests.put(updated);

    let xpAwarded = false;
    if (nextCompleted && existing.xpReward > 0) {
      const res = await this.awardXp({
        amount: existing.xpReward,
        source: `Quest: ${existing.title}`,
        realm: existing.linkedRealm ?? 'guild',
        note: existing.questType,
        dedupeKey: `quest:${existing.id}`,
      });
      xpAwarded = res.awarded;
      if (existing.questType === 'side') {
        await this.unlockAchievement('first-side-quest');
      }
    }
    return { quest: updated, xpAwarded };
  },

  async deleteQuest(id: string): Promise<void> {
    await db.quests.delete(id);
  },

  async listSideQuestHistory(): Promise<SideQuestHistoryItem[]> {
    const rows = await db.sideQuestHistory.toArray();
    return rows.sort((a, b) => b.actedAt.localeCompare(a.actedAt));
  },

  async suggestSideQuest(options: {
    schedule: SchedulePreferences;
    categoryFilter?: string;
    maxDurationMin?: number;
    indoorOnly?: boolean;
    includeSocial?: boolean;
    excludeTemplateId?: string;
  }): Promise<SideQuestTemplate | null> {
    const candidates = filterSideQuestsForSchedule(options).filter(
      (q) => q.id !== options.excludeTemplateId
    );
    const pool = candidates.length > 0 ? candidates : filterSideQuestsForSchedule(options);
    if (pool.length === 0) return null;

    const history = await this.listSideQuestHistory();
    const recentIds = new Set(history.slice(0, 8).map((h) => h.templateId));
    const fresh = pool.filter((q) => !recentIds.has(q.id));
    const pickFrom = fresh.length > 0 ? fresh : pool;
    const index = Math.floor(Math.random() * pickFrom.length);
    return pickFrom[index];
  },

  async recordSideQuestAction(
    template: Pick<SideQuestTemplate, 'id' | 'title' | 'category' | 'description' | 'durationMin' | 'xpReward'>,
    status: SideQuestHistoryItem['status']
  ): Promise<void> {
    const ts = nowIso();
    const entry: SideQuestHistoryItem = {
      id: createId('sqh'),
      templateId: template.id,
      title: template.title,
      category: template.category,
      status,
      actedAt: ts,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.sideQuestHistory.put(entry);

    if (status === 'accepted') {
      await this.addQuest({
        title: template.title,
        description: template.description,
        questType: 'side',
        priority: 'low',
        timeEstimateMin: template.durationMin,
        difficulty: 'gentle',
        xpReward: template.xpReward,
        notes: `Side Quest (${template.category})`,
        recurrence: 'none',
        subtasks: [],
        linkedRealm: 'guild',
      });
    } else if (status === 'completed') {
      await this.awardXp({
        amount: template.xpReward,
        source: `Side Quest: ${template.title}`,
        realm: 'guild',
        note: template.category,
        dedupeKey: `sq:${template.id}:${ts.slice(0, 10)}`,
      });
      await this.unlockAchievement('first-side-quest');
    }
  },

  async listMasteryPaths(): Promise<MasteryPath[]> {
    await this.seedGuildDefaults();
    return db.masteryPaths.toArray();
  },

  async addMasteryPath(name: string, description: string): Promise<MasteryPath> {
    const ts = nowIso();
    const path: MasteryPath = {
      id: createId('mpath'),
      name: name.trim(),
      group: 'custom',
      description: description.trim(),
      skills: [],
      createdAt: ts,
      updatedAt: ts,
    };
    await db.masteryPaths.put(path);
    return path;
  },

  async addSkillToPath(pathId: string, skillName: string, targetXp = 100): Promise<void> {
    const path = await db.masteryPaths.get(pathId);
    if (!path) return;
    await db.masteryPaths.put({
      ...path,
      skills: [
        ...path.skills,
        {
          id: createId('skill'),
          name: skillName.trim(),
          xp: 0,
          targetXp: Math.max(10, targetXp),
          notes: '',
        },
      ],
      updatedAt: nowIso(),
    });
  },

  async practiceMasterySkill(pathId: string, skillId: string, xpGain = 10): Promise<void> {
    const path = await db.masteryPaths.get(pathId);
    if (!path) return;
    const skill = path.skills.find((s) => s.id === skillId);
    if (!skill) return;

    await db.masteryPaths.put({
      ...path,
      skills: path.skills.map((s) =>
        s.id === skillId ? { ...s, xp: s.xp + xpGain } : s
      ),
      updatedAt: nowIso(),
    });
    await this.awardXp({
      amount: xpGain,
      source: `Mastery: ${path.name} — ${skill.name}`,
      realm: 'guild',
      note: 'Skill practice',
    });
  },

  async listAchievements(): Promise<AchievementItem[]> {
    await this.seedGuildDefaults();
    const all = await db.achievements.toArray();
    const byKey = new Map<string, AchievementItem>();
    for (const item of all) {
      const prev = byKey.get(item.key);
      if (!prev || (!prev.unlocked && item.unlocked)) {
        byKey.set(item.key, item);
      }
    }
    return Array.from(byKey.values());
  },

  async listRewards(): Promise<RewardItem[]> {
    await this.seedGuildDefaults();
    const all = await db.rewards.toArray();
    const seen = new Set<string>();
    return all.filter((r) => {
      const k = r.title.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  },

  async addReward(title: string, description: string, xpCost: number): Promise<RewardItem> {
    const ts = nowIso();
    const reward: RewardItem = {
      id: createId('rew'),
      title: title.trim(),
      description: description.trim(),
      xpCost: Math.max(10, Math.round(xpCost)),
      redeemedCount: 0,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.rewards.put(reward);
    return reward;
  },

  async redeemReward(id: string): Promise<{ ok: boolean; message: string }> {
    const [reward, profile] = await Promise.all([
      db.rewards.get(id),
      profileRepository.getProfile(),
    ]);
    if (!reward) return { ok: false, message: 'Reward not found.' };
    const available = getSpendableXp(profile);
    if (available < reward.xpCost) {
      return {
        ok: false,
        message: `Need ${reward.xpCost - available} more spendable XP to redeem "${reward.title}".`,
      };
    }
    const ts = nowIso();
    await db.rewards.update(id, {
      redeemedCount: reward.redeemedCount + 1,
      lastRedeemedAt: ts,
      updatedAt: ts,
    });
    await profileRepository.updateProfile({
      spentXp: (profile.spentXp ?? 0) + reward.xpCost,
    });
    return { ok: true, message: `Redeemed "${reward.title}"!` };
  },

  async deleteReward(id: string): Promise<void> {
    await db.rewards.delete(id);
  },

  async listXpHistory(limit = 30): Promise<XpHistoryEntry[]> {
    const items = await db.xpHistory.toArray();
    return items.sort((a, b) => b.awardedAt.localeCompare(a.awardedAt)).slice(0, limit);
  },
};
