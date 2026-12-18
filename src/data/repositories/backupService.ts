import { db } from '../db';
import { initializeDatabase } from '../seed';

export interface OraculumBackupPayload {
  schema: 'oraculum-backup';
  version: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export interface BackupPreviewSummary {
  exportedAt: string;
  totalRecords: number;
  counts: {
    journalEntries: number;
    readingBooks: number;
    financeTransactions: number;
    tasks: number;
    workoutSessions: number;
    quests: number;
  };
}

const AUTO_BACKUP_STORAGE_KEY = 'oraculum_auto_backup_v1';

export const backupService = {
  inspectBackup(rawJson: string): BackupPreviewSummary {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed as OraculumBackupPayload).schema !== 'oraculum-backup' ||
      typeof (parsed as OraculumBackupPayload).tables !== 'object'
    ) {
      throw new Error('This file does not match the Oraculum backup format.');
    }

    const payload = parsed as OraculumBackupPayload;
    let totalRecords = 0;
    for (const arr of Object.values(payload.tables)) {
      if (Array.isArray(arr)) totalRecords += arr.length;
    }

    return {
      exportedAt: payload.exportedAt || 'Unknown date',
      totalRecords,
      counts: {
        journalEntries: Array.isArray(payload.tables.journalEntries)
          ? payload.tables.journalEntries.length
          : 0,
        readingBooks: Array.isArray(payload.tables.readingBooks)
          ? payload.tables.readingBooks.length
          : 0,
        financeTransactions: Array.isArray(payload.tables.financeTransactions)
          ? payload.tables.financeTransactions.length
          : 0,
        tasks: Array.isArray(payload.tables.tasks) ? payload.tables.tasks.length : 0,
        workoutSessions: Array.isArray(payload.tables.workoutSessions)
          ? payload.tables.workoutSessions.length
          : 0,
        quests: Array.isArray(payload.tables.quests) ? payload.tables.quests.length : 0,
      },
    };
  },

  async saveAutoLocalSnapshot(): Promise<string> {
    const payload = await this.exportAllData();
    try {
      localStorage.setItem(AUTO_BACKUP_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      throw new Error('Local snapshot exceeded browser localStorage quota; please use JSON download.');
    }
    return payload.exportedAt;
  },

  getAutoLocalSnapshot(): { savedAt: string; rawJson: string } | null {
    try {
      const raw = localStorage.getItem(AUTO_BACKUP_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as OraculumBackupPayload;
      if (parsed.schema !== 'oraculum-backup') return null;
      return { savedAt: parsed.exportedAt, rawJson: raw };
    } catch {
      return null;
    }
  },

  async exportAllData(): Promise<OraculumBackupPayload> {
    const tables: Record<string, unknown[]> = {};
    for (const table of db.tables) {
      tables[table.name] = await table.toArray();
    }
    return {
      schema: 'oraculum-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      tables,
    };
  },

  async importAllData(rawJson: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed as OraculumBackupPayload).schema !== 'oraculum-backup' ||
      typeof (parsed as OraculumBackupPayload).tables !== 'object'
    ) {
      throw new Error('This file does not match the Oraculum backup format.');
    }

    const payload = parsed as OraculumBackupPayload;

    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        const incoming = payload.tables[table.name];
        if (Array.isArray(incoming)) {
          await table.clear();
          if (incoming.length > 0) {
            await table.bulkPut(incoming as never[]);
          }
        }
      }
    });

    // Ensure core records & built-in themes exist even if backup omitted them
    await initializeDatabase();
  },

  async resetAllData(): Promise<void> {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
    await initializeDatabase();
  },
};

/**
 * Local application-level passcode hash using Web Crypto SHA-256.
 * Note: This provides app-level privacy within the browser UI, not cryptographic E2E encryption.
 */
export async function hashPasscode(passcode: string): Promise<string> {
  const salted = `oraculum_local_lock_v1:${passcode}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic non-crypto hash if subtle is unavailable in insecure context
  let h = 2166136261;
  for (let i = 0; i < salted.length; i += 1) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv1a_${(h >>> 0).toString(16)}`;
}
