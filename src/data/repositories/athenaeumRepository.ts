import { db } from '../db';
import { createId, nowIso } from '../seed';
import { buildSeedReadingBook, INITIAL_TBR_BOOKS } from '../tbrSeed';
import { guildRepository } from './guildRepository';
import type { ReadingBook, ReadingSession } from '../../types/models';

export const BOOK_SHELVES: Array<{ id: ReadingBook['shelf']; label: string }> = [
  { id: 'reading', label: 'Currently Reading' },
  { id: 'want', label: 'Want to Read' },
  { id: 'finished', label: 'Finished' },
  { id: 'paused', label: 'Paused' },
  { id: 'abandoned', label: 'Abandoned' },
];

let tbrSeedPromise: Promise<void> | null = null;

export const athenaeumRepository = {
  async seedTbrCollection(): Promise<void> {
    if (tbrSeedPromise) return tbrSeedPromise;
    tbrSeedPromise = (async () => {
      const existing = await db.readingBooks.toArray();
      const existingIds = new Set(existing.map((b) => b.id));
      const existingTitles = new Set(existing.map((b) => b.title.trim().toLowerCase()));
      const ts = nowIso();

      const missing: ReadingBook[] = [];
      for (const entry of INITIAL_TBR_BOOKS) {
        if (existingIds.has(entry.id)) continue;
        if (existingTitles.has(entry.title.trim().toLowerCase())) continue;
        missing.push(buildSeedReadingBook(entry, ts));
      }

      if (missing.length > 0) {
        await db.readingBooks.bulkPut(missing);
      }
    })();

    try {
      await tbrSeedPromise;
    } finally {
      tbrSeedPromise = null;
    }
  },

  async listBooks(): Promise<ReadingBook[]> {
    await this.seedTbrCollection();
    const rows = await db.readingBooks.toArray();
    return rows.sort((a, b) => {
      if (Boolean(a.isPrimaryCurrentRead) !== Boolean(b.isPrimaryCurrentRead)) {
        return a.isPrimaryCurrentRead ? -1 : 1;
      }
      return b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id);
    });
  },

  async getPrimaryCurrentRead(): Promise<ReadingBook | null> {
    await this.seedTbrCollection();
    const rows = await db.readingBooks.toArray();
    return rows.find((b) => b.isPrimaryCurrentRead === true) ?? null;
  },

  async setPrimaryCurrentRead(bookId: string | null, todayKey?: string): Promise<void> {
    const rows = await db.readingBooks.toArray();
    const ts = nowIso();
    await db.transaction('rw', db.readingBooks, async () => {
      for (const row of rows) {
        if (bookId && row.id === bookId) {
          const patch: Partial<ReadingBook> = {
            isPrimaryCurrentRead: true,
            shelf: row.shelf === 'want' ? 'reading' : row.shelf,
            startDate: row.startDate || todayKey,
            updatedAt: ts,
          };
          await db.readingBooks.update(row.id, patch);
        } else if (row.isPrimaryCurrentRead) {
          await db.readingBooks.update(row.id, {
            isPrimaryCurrentRead: false,
            updatedAt: ts,
          });
        }
      }
    });
  },

  async addBook(input: Omit<ReadingBook, 'id' | 'createdAt' | 'updatedAt'>): Promise<ReadingBook> {
    const ts = nowIso();
    const book: ReadingBook = {
      ...input,
      id: createId('rbook'),
      isPrimaryCurrentRead: Boolean(input.isPrimaryCurrentRead),
      customShelves: input.customShelves ?? [],
      createdAt: ts,
      updatedAt: ts,
    };
    await db.readingBooks.put(book);
    if (book.isPrimaryCurrentRead) {
      await this.setPrimaryCurrentRead(book.id, book.startDate);
    }
    return book;
  },

  async updateBook(id: string, patch: Partial<ReadingBook>): Promise<void> {
    await db.readingBooks.update(id, { ...patch, updatedAt: nowIso() });
  },

  async deleteBook(id: string): Promise<void> {
    await db.transaction('rw', [db.readingBooks, db.readingSessions], async () => {
      await db.readingSessions.where('bookId').equals(id).delete();
      await db.readingBooks.delete(id);
    });
  },

  async listSessions(): Promise<ReadingSession[]> {
    const rows = await db.readingSessions.toArray();
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  async logReadingPages(
    bookId: string,
    pagesRead: number,
    date: string,
    notes?: string
  ): Promise<{ book: ReadingBook | null; xpAwarded: boolean }> {
    const existing = await db.readingBooks.get(bookId);
    if (!existing) return { book: null, xpAwarded: false };
    const safePages = Math.max(1, Math.round(pagesRead));
    const ts = nowIso();

    const nextPage =
      existing.totalPages > 0
        ? Math.min(existing.totalPages, existing.currentPage + safePages)
        : existing.currentPage + safePages;
    const finishedNow = existing.totalPages > 0 && nextPage >= existing.totalPages;

    const updatedBook: ReadingBook = {
      ...existing,
      currentPage: nextPage,
      shelf: finishedNow ? 'finished' : existing.shelf === 'want' ? 'reading' : existing.shelf,
      startDate: existing.startDate || date,
      finishDate: finishedNow ? existing.finishDate || date : existing.finishDate,
      updatedAt: ts,
    };

    const session: ReadingSession = {
      id: createId('rsess'),
      bookId,
      date,
      pagesRead: safePages,
      notes: notes?.trim() || '',
      createdAt: ts,
      updatedAt: ts,
    };

    await db.transaction('rw', [db.readingBooks, db.readingSessions], async () => {
      await db.readingBooks.put(updatedBook);
      await db.readingSessions.put(session);
    });

    const res = await guildRepository.awardXp({
      amount: Math.min(35, Math.max(10, Math.round(safePages * 0.5))),
      source: `Reading: ${updatedBook.title}`,
      realm: 'athenaeum',
      note: `${safePages} pages`,
      dedupeKey: `read:${session.id}`,
    });

    const allSessions = await db.readingSessions.toArray();
    const totalPagesRead = allSessions.reduce((sum, s) => sum + s.pagesRead, 0);
    if (totalPagesRead >= 100) {
      await guildRepository.unlockAchievement('read-100-pages');
    }

    return { book: updatedBook, xpAwarded: res.awarded };
  },

  async setCurrentPage(
    bookId: string,
    newCurrentPage: number,
    date: string
  ): Promise<{ book: ReadingBook | null; xpAwarded: boolean }> {
    const existing = await db.readingBooks.get(bookId);
    if (!existing) return { book: null, xpAwarded: false };

    const safeTarget =
      existing.totalPages > 0
        ? Math.min(existing.totalPages, Math.max(0, Math.round(newCurrentPage)))
        : Math.max(0, Math.round(newCurrentPage));

    const delta = safeTarget - existing.currentPage;
    if (delta > 0) {
      return this.logReadingPages(bookId, delta, date);
    }

    const updatedBook: ReadingBook = {
      ...existing,
      currentPage: safeTarget,
      updatedAt: nowIso(),
    };
    await db.readingBooks.put(updatedBook);
    return { book: updatedBook, xpAwarded: false };
  },
};
