import type { WorkoutSession } from '../types/models';

export interface SessionStatsSummary {
  totalSets: number;
  completedSets: number;
  totalReps: number;
  totalVolume: number;
  completionPct: number;
}

export function computeSessionStats(session: WorkoutSession): SessionStatsSummary {
  const totalSets = session.completedSets.length;
  const done = session.completedSets.filter((s) => s.completed);
  const completedSets = done.length;
  const totalReps = done.reduce((sum, s) => sum + Math.max(0, s.reps ?? 0), 0);
  const totalVolume = Math.round(
    done.reduce((sum, s) => sum + Math.max(0, s.reps ?? 0) * Math.max(0, s.weight ?? 0), 0) * 10
  ) / 10;
  const completionPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

  return {
    totalSets,
    completedSets,
    totalReps,
    totalVolume,
    completionPct,
  };
}

export interface ExerciseProgressionPoint {
  date: string;
  label: string;
  maxWeight: number;
  totalVolume: number;
  totalReps: number;
}

export function computeExerciseProgression(
  sessions: WorkoutSession[],
  exerciseName: string
): ExerciseProgressionPoint[] {
  const target = exerciseName.trim().toLowerCase();
  if (!target) return [];

  const points: ExerciseProgressionPoint[] = [];
  const chronological = [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  for (const session of chronological) {
    const matching = session.completedSets.filter(
      (s) => s.completed && s.exerciseName.trim().toLowerCase() === target
    );
    if (matching.length === 0) continue;

    let maxWeight = 0;
    let totalVolume = 0;
    let totalReps = 0;
    for (const s of matching) {
      const w = Math.max(0, s.weight ?? 0);
      const r = Math.max(0, s.reps ?? 0);
      if (w > maxWeight) maxWeight = w;
      totalReps += r;
      totalVolume += w * r;
    }

    const date = session.startedAt.slice(0, 10);
    points.push({
      date,
      label: date.slice(5),
      maxWeight: Math.round(maxWeight * 10) / 10,
      totalVolume: Math.round(totalVolume * 10) / 10,
      totalReps,
    });
  }

  return points;
}

export interface WeeklyConsistencyDay {
  dateKey: string;
  label: string;
  count: number;
  minutes: number;
}

function addDaysToKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeWeeklyConsistency(
  sessions: WorkoutSession[],
  todayKey: string
): WeeklyConsistencyDay[] {
  const days: WeeklyConsistencyDay[] = [];
  const weekdayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let offset = -6; offset <= 0; offset += 1) {
    const dk = addDaysToKey(todayKey, offset);
    const [y, m, d] = dk.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const daySessions = sessions.filter((s) => s.startedAt.slice(0, 10) === dk);
    days.push({
      dateKey: dk,
      label: weekdayShort[dt.getDay()] ?? dk.slice(5),
      count: daySessions.length,
      minutes: daySessions.reduce((sum, s) => sum + Math.max(0, s.durationMin), 0),
    });
  }

  return days;
}
