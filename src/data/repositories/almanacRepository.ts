import { db } from '../db';
import { createId, nowIso } from '../seed';
import { guildRepository } from './guildRepository';
import { broadcastCelebration } from '../companionBridge';
import type { CalendarEvent, HabitItem, TaskItem } from '../../types/models';

export const almanacRepository = {
  async listEvents(): Promise<CalendarEvent[]> {
    const rows = await db.calendarEvents.toArray();
    return rows.sort((a, b) => a.startAt.localeCompare(b.startAt));
  },

  async addEvent(input: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<CalendarEvent> {
    const ts = nowIso();
    const record: CalendarEvent = {
      ...input,
      id: createId('evt'),
      createdAt: ts,
      updatedAt: ts,
    };
    await db.calendarEvents.put(record);
    return record;
  },

  async updateEvent(id: string, patch: Partial<CalendarEvent>): Promise<void> {
    await db.calendarEvents.update(id, { ...patch, updatedAt: nowIso() });
  },

  async moveEventToDate(id: string, targetDateKey: string): Promise<void> {
    const existing = await db.calendarEvents.get(id);
    if (!existing) return;
    const startSuffix = existing.startAt.slice(10) || 'T09:00';
    const endSuffix = existing.endAt.slice(10) || 'T10:00';
    await db.calendarEvents.update(id, {
      startAt: `${targetDateKey}${startSuffix}`,
      endAt: `${targetDateKey}${endSuffix}`,
      updatedAt: nowIso(),
    });
  },

  async deleteEvent(id: string): Promise<void> {
    await db.calendarEvents.delete(id);
  },

  async listTasks(): Promise<TaskItem[]> {
    const rows = await db.tasks.toArray();
    return rows.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31');
    });
  },

  async addTask(input: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'completed' | 'completedAt'>): Promise<TaskItem> {
    const ts = nowIso();
    const task: TaskItem = {
      ...input,
      id: createId('task'),
      completed: false,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.tasks.put(task);
    return task;
  },

  async updateTask(id: string, patch: Partial<TaskItem>): Promise<void> {
    await db.tasks.update(id, { ...patch, updatedAt: nowIso() });
  },

  async toggleTaskComplete(id: string): Promise<{ task: TaskItem | null; xpAwarded: boolean }> {
    const existing = await db.tasks.get(id);
    if (!existing) return { task: null, xpAwarded: false };
    const completed = !existing.completed;
    const ts = nowIso();
    const updated: TaskItem = {
      ...existing,
      completed,
      completedAt: completed ? ts : undefined,
      updatedAt: ts,
    };
    await db.tasks.put(updated);
    let xpAwarded = false;
    if (completed) {
      const res = await guildRepository.awardXp({
        amount: 15,
        source: `Task: ${updated.title}`,
        realm: 'almanac',
        note: updated.category,
        dedupeKey: `task:${updated.id}`,
      });
      xpAwarded = res.awarded;
      broadcastCelebration('task-completed', updated.title);
    }
    return { task: updated, xpAwarded };
  },

  async deleteTask(id: string): Promise<void> {
    await db.tasks.delete(id);
  },

  async listHabits(): Promise<HabitItem[]> {
    return db.habits.toArray();
  },

  async addHabit(input: Omit<HabitItem, 'id' | 'createdAt' | 'updatedAt' | 'completedDates'>): Promise<HabitItem> {
    const ts = nowIso();
    const habit: HabitItem = {
      ...input,
      id: createId('hab'),
      completedDates: [],
      createdAt: ts,
      updatedAt: ts,
    };
    await db.habits.put(habit);
    return habit;
  },

  async toggleHabitDate(id: string, dateKey: string): Promise<{ completed: boolean; xpAwarded: boolean }> {
    const existing = await db.habits.get(id);
    if (!existing) return { completed: false, xpAwarded: false };
    const has = existing.completedDates.includes(dateKey);
    const nextDates = has
      ? existing.completedDates.filter((d) => d !== dateKey)
      : [...existing.completedDates, dateKey];
    await db.habits.update(id, { completedDates: nextDates, updatedAt: nowIso() });
    let xpAwarded = false;
    if (!has) {
      const res = await guildRepository.awardXp({
        amount: 10,
        source: `Habit: ${existing.title}`,
        realm: 'almanac',
        note: dateKey,
        dedupeKey: `habit:${existing.id}:${dateKey}`,
      });
      xpAwarded = res.awarded;
      broadcastCelebration('task-completed', existing.title);
    }
    return { completed: !has, xpAwarded };
  },

  async toggleHabitPaused(id: string): Promise<void> {
    const existing = await db.habits.get(id);
    if (!existing) return;
    await db.habits.update(id, { paused: !existing.paused, updatedAt: nowIso() });
  },

  async deleteHabit(id: string): Promise<void> {
    await db.habits.delete(id);
  },
};
