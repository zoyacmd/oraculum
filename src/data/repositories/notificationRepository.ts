import { db } from '../db';
import { createId, nowIso } from '../seed';
import type { AppNotification } from '../../types/models';

export const notificationRepository = {
  async listNotifications(): Promise<AppNotification[]> {
    const items = await db.notifications.toArray();
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async addNotification(input: {
    title: string;
    message: string;
    category: AppNotification['category'];
    actionRoute?: string;
  }): Promise<AppNotification> {
    const ts = nowIso();
    const record: AppNotification = {
      id: createId('notif'),
      title: input.title,
      message: input.message,
      category: input.category,
      read: false,
      actionRoute: input.actionRoute,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.notifications.put(record);
    return record;
  },

  async markRead(id: string): Promise<void> {
    await db.notifications.update(id, { read: true, updatedAt: nowIso() });
  },

  async snoozeNotification(id: string, minutes = 30): Promise<string> {
    const snoozedUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    await db.notifications.update(id, { snoozedUntil, updatedAt: nowIso() });
    return snoozedUntil;
  },

  async dismissNotification(id: string): Promise<void> {
    await db.notifications.delete(id);
  },

  async markAllRead(): Promise<void> {
    const ts = nowIso();
    await db.notifications.toCollection().modify({ read: true, updatedAt: ts });
  },

  async clearAll(): Promise<void> {
    await db.notifications.clear();
  },
};
