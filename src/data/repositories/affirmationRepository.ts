import { db } from '../db';
import { createId, nowIso } from '../seed';
import { getLocalDateKey } from '../treasuryCalculations';
import type { AffirmationItem } from '../../types/models';

export const AFFIRMATION_CATEGORIES = [
  'Self-worth',
  'Confidence',
  'Discipline',
  'Growth',
  'Emotional wellbeing',
  'Rest',
  'Creativity',
  'Academic confidence',
  'Resilience',
  'Independence',
  'Hope',
] as const;

const BUILT_IN_AFFIRMATIONS: Array<{ text: string; category: string }> = [
  { text: 'I am allowed to grow at my own pace.', category: 'Growth' },
  { text: 'I am worthy even on days when I accomplish very little.', category: 'Self-worth' },
  { text: 'Small efforts, repeated consistently, create extraordinary change.', category: 'Discipline' },
  { text: 'I can be a work in progress and still be proud of myself.', category: 'Confidence' },
  { text: 'Rest is part of my progress.', category: 'Rest' },
  { text: 'I am not behind; I am on my own orbit.', category: 'Hope' },
  { text: 'I can begin again without punishing myself for yesterday.', category: 'Resilience' },
  { text: 'Even in the dark, I am capable of finding my way.', category: 'Resilience' },
  { text: 'My curiosity is a quiet strength worth tending.', category: 'Creativity' },
  { text: 'I can learn difficult things one calm hour at a time.', category: 'Academic confidence' },
  { text: 'I do not need permission to take gentle care of my mind.', category: 'Emotional wellbeing' },
  { text: 'Building my own path slowly is still building.', category: 'Independence' },
  { text: 'Progress does not vanish when I pause to breathe.', category: 'Rest' },
  { text: 'My best today does not have to look like yesterday’s best.', category: 'Self-worth' },
];

export const affirmationRepository = {
  async seedDefaults(): Promise<void> {
    const count = await db.affirmations.count();
    if (count > 0) return;
    const ts = nowIso();
    await db.affirmations.bulkPut(
      BUILT_IN_AFFIRMATIONS.map((a) => ({
        id: createId('aff'),
        text: a.text,
        category: a.category,
        isFavorite: false,
        isCustom: false,
        createdAt: ts,
        updatedAt: ts,
      }))
    );
  },

  async listAffirmations(): Promise<AffirmationItem[]> {
    await this.seedDefaults();
    return db.affirmations.toArray();
  },

  async getDailyAffirmation(dateKey: string = getLocalDateKey()): Promise<AffirmationItem> {
    const all = await this.listAffirmations();
    const alreadyForDate = all.find((a) => a.lastShownDate === dateKey);
    if (alreadyForDate) return alreadyForDate;

    let hash = 0;
    for (let i = 0; i < dateKey.length; i += 1) {
      hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
    }
    const chosen = all[hash % all.length];
    await db.affirmations.update(chosen.id, { lastShownDate: dateKey, updatedAt: nowIso() });
    return { ...chosen, lastShownDate: dateKey };
  },

  async addCustomAffirmation(text: string, category: string): Promise<AffirmationItem> {
    const ts = nowIso();
    const record: AffirmationItem = {
      id: createId('aff'),
      text: text.trim(),
      category: category || 'Self-worth',
      isFavorite: false,
      isCustom: true,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.affirmations.put(record);
    return record;
  },

  async toggleFavorite(id: string): Promise<AffirmationItem | null> {
    const existing = await db.affirmations.get(id);
    if (!existing) return null;
    const updated = { ...existing, isFavorite: !existing.isFavorite, updatedAt: nowIso() };
    await db.affirmations.put(updated);
    return updated;
  },

  async saveReflection(id: string, note: string): Promise<void> {
    await db.affirmations.update(id, { reflectionNote: note.trim(), updatedAt: nowIso() });
  },

  async deleteCustomAffirmation(id: string): Promise<void> {
    const item = await db.affirmations.get(id);
    if (item && item.isCustom) {
      await db.affirmations.delete(id);
    }
  },
};
