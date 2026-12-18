import { db } from '../db';
import { createId, nowIso } from '../seed';
import { guildRepository } from './guildRepository';
import type { JournalBook, JournalEntry } from '../../types/models';

export interface JournalBookWithStats extends JournalBook {
  entryCount: number;
}

export const DEFAULT_CELESTIAL_JOURNAL_ID = 'book_my_celestial_journal';
export const DEFAULT_CELESTIAL_JOURNAL_TITLE = 'My Celestial Journal';
export const DEFAULT_CELESTIAL_JOURNAL_SUBTITLE = 'A collection of thoughts, memories and becoming.';

export const BOOK_COVER_PALETTE = [
  { id: 'midnight-navy', label: 'Midnight Navy', hex: '#121C3A', accent: '#C2D9EB' },
  { id: 'dusty-periwinkle', label: 'Dusty Periwinkle', hex: '#283663', accent: '#E8ECF5' },
  { id: 'muted-violet', label: 'Muted Violet', hex: '#342652', accent: '#D4A5B5' },
  { id: 'deep-astral', label: 'Astral Indigo', hex: '#162B45', accent: '#DFC98A' },
  { id: 'plum-velvet', label: 'Vintage Plum', hex: '#3E2539', accent: '#F1EAD9' },
] as const;

export const JOURNAL_MOODS = [
  'Serene',
  'Curious',
  'Reflective',
  'Hopeful',
  'Tired',
  'Inspired',
  'Grateful',
  'Overwhelmed',
] as const;

let scriptoriumSeedPromise: Promise<void> | null = null;

export const scriptoriumRepository = {
  async seedStarterBookIfEmpty(): Promise<void> {
    if (scriptoriumSeedPromise) return scriptoriumSeedPromise;
    scriptoriumSeedPromise = (async () => {
      const existingBooks = await db.journalBooks.toArray();
      const ts = nowIso();

      if (existingBooks.length === 0) {
        await db.journalBooks.put({
          id: DEFAULT_CELESTIAL_JOURNAL_ID,
          title: DEFAULT_CELESTIAL_JOURNAL_TITLE,
          subtitle: DEFAULT_CELESTIAL_JOURNAL_SUBTITLE,
          category: 'Personal Journal',
          coverColor: '#121C3A',
          spineStyle: 'celestial',
          description: 'A quiet midnight-blue volume for daily thoughts, memories, and becoming.',
          archived: false,
          isPrivate: true,
          createdAt: ts,
          updatedAt: ts,
        });
        return;
      }

      // Safe non-destructive migration for pre-existing starter books:
      // remove only zero-entry duplicates of legacy starter books, and gently upgrade the main
      // legacy "Midnight Reflections" volume into "My Celestial Journal" without losing entries.
      const entries = await db.journalEntries.toArray();
      const entryCountByBook = new Map<string, number>();
      for (const entry of entries) {
        entryCountByBook.set(entry.bookId, (entryCountByBook.get(entry.bookId) ?? 0) + 1);
      }

      const hasMainJournal = existingBooks.some(
        (b) => b.id === DEFAULT_CELESTIAL_JOURNAL_ID || b.title === DEFAULT_CELESTIAL_JOURNAL_TITLE
      );
      const legacyStarterBooks = existingBooks.filter(
        (b) => b.id === 'book_starter_midnight' || b.title === 'Midnight Reflections'
      );

      if (legacyStarterBooks.length > 0) {
        let upgradedOne = hasMainJournal;
        for (const legacy of legacyStarterBooks) {
          const count = entryCountByBook.get(legacy.id) ?? 0;
          if (!upgradedOne) {
            await db.journalBooks.update(legacy.id, {
              title: DEFAULT_CELESTIAL_JOURNAL_TITLE,
              subtitle: DEFAULT_CELESTIAL_JOURNAL_SUBTITLE,
              coverColor: '#121C3A',
              spineStyle: 'celestial',
              updatedAt: ts,
            });
            upgradedOne = true;
          } else if (count === 0) {
            await db.journalBooks.delete(legacy.id);
          }
        }
      }
    })();
    try {
      await scriptoriumSeedPromise;
    } finally {
      scriptoriumSeedPromise = null;
    }
  },

  async listBooks(includeArchived = false): Promise<JournalBookWithStats[]> {
    await this.seedStarterBookIfEmpty();
    const [books, entries] = await Promise.all([
      db.journalBooks.toArray(),
      db.journalEntries.toArray(),
    ]);

    const counts = new Map<string, number>();
    const latestMap = new Map<string, string>();
    for (const e of entries) {
      counts.set(e.bookId, (counts.get(e.bookId) ?? 0) + 1);
      const prev = latestMap.get(e.bookId);
      if (!prev || e.updatedAt > prev) {
        latestMap.set(e.bookId, e.updatedAt);
      }
    }

    return books
      .filter((b) => includeArchived || !b.archived)
      .map((b) => ({
        ...b,
        entryCount: counts.get(b.id) ?? 0,
        lastEntryAt: latestMap.get(b.id) ?? b.lastEntryAt,
      }))
      .sort((a, b) => (b.lastEntryAt ?? b.updatedAt).localeCompare(a.lastEntryAt ?? a.updatedAt));
  },

  async createBook(input: {
    title: string;
    subtitle?: string;
    category: string;
    coverColor: string;
    coverImage?: string;
    spineStyle: JournalBook['spineStyle'];
    description?: string;
  }): Promise<JournalBook> {
    const title = input.title.trim();
    if (!title) throw new Error('Book title is required.');
    const ts = nowIso();
    const book: JournalBook = {
      id: createId('book'),
      title,
      subtitle: input.subtitle?.trim() || '',
      category: input.category.trim() || 'Personal Journal',
      coverColor: input.coverColor || '#162144',
      coverImage: input.coverImage,
      spineStyle: input.spineStyle || 'celestial',
      description: input.description?.trim() || '',
      archived: false,
      isPrivate: true,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.journalBooks.put(book);
    return book;
  },

  async updateBook(id: string, patch: Partial<JournalBook>): Promise<JournalBook | null> {
    const existing = await db.journalBooks.get(id);
    if (!existing) return null;
    const updated: JournalBook = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() || existing.title : existing.title,
      updatedAt: nowIso(),
    };
    await db.journalBooks.put(updated);
    return updated;
  },

  async deleteBook(id: string): Promise<void> {
    await db.transaction('rw', [db.journalBooks, db.journalEntries], async () => {
      await db.journalEntries.where('bookId').equals(id).delete();
      await db.journalBooks.delete(id);
    });
  },

  async listEntries(bookId: string): Promise<JournalEntry[]> {
    const rows = await db.journalEntries.where('bookId').equals(bookId).toArray();
    return rows.sort((a, b) => {
      const dCmp = b.entryDate.localeCompare(a.entryDate);
      if (dCmp !== 0) return dCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
  },

  async saveEntry(
    bookId: string,
    input: {
      id?: string;
      entryDate: string;
      entryTime?: string;
      title: string;
      contentHtml: string;
      mood: string;
      tags: string[];
      isFavorite?: boolean;
      isBookmarked?: boolean;
      attachments?: string[];
    }
  ): Promise<{ entry: JournalEntry; xpAwarded: boolean }> {
    const ts = nowIso();
    const existing = input.id ? await db.journalEntries.get(input.id) : undefined;
    const nowLocal = new Date();
    const fallbackTime = `${String(nowLocal.getHours()).padStart(2, '0')}:${String(nowLocal.getMinutes()).padStart(2, '0')}`;
    const entry: JournalEntry = {
      id: existing?.id ?? createId('jentry'),
      bookId,
      entryDate: input.entryDate,
      entryTime: input.entryTime ?? existing?.entryTime ?? fallbackTime,
      title: input.title.trim() || 'Untitled Page',
      contentHtml: input.contentHtml,
      mood: input.mood || 'Reflective',
      tags: input.tags,
      isFavorite: input.isFavorite ?? existing?.isFavorite ?? false,
      isBookmarked: input.isBookmarked ?? existing?.isBookmarked ?? false,
      attachments: input.attachments ?? existing?.attachments ?? [],
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    };

    await db.transaction('rw', [db.journalEntries, db.journalBooks], async () => {
      await db.journalEntries.put(entry);
      await db.journalBooks.update(bookId, { lastEntryAt: ts, updatedAt: ts });
    });

    const hasReadableText = entry.contentHtml.replace(/<[^>]+>/g, '').trim().length >= 8;
    let xpAwarded = false;
    if (hasReadableText) {
      const res = await guildRepository.awardXp({
        amount: 20,
        source: `Scriptorium: ${entry.title}`,
        realm: 'scriptorium',
        note: `Journal entry (${entry.entryDate})`,
        dedupeKey: `journal:${entry.id}`,
      });
      xpAwarded = res.awarded;
      await guildRepository.unlockAchievement('first-journal');
    }

    return { entry, xpAwarded };
  },

  async toggleEntryFlag(
    id: string,
    field: 'isFavorite' | 'isBookmarked'
  ): Promise<JournalEntry | null> {
    const existing = await db.journalEntries.get(id);
    if (!existing) return null;
    const updated: JournalEntry = {
      ...existing,
      [field]: !existing[field],
      updatedAt: nowIso(),
    };
    await db.journalEntries.put(updated);
    return updated;
  },

  async deleteEntry(id: string): Promise<void> {
    await db.journalEntries.delete(id);
  },
};
