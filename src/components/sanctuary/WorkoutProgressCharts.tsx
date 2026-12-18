import { useEffect, useMemo, useState } from 'react';
import {
  computeExerciseProgression,
  computeWeeklyConsistency,
} from '../../data/sanctuaryMath';
import { getLocalDateKey } from '../../data/treasuryCalculations';
import type { WorkoutSession } from '../../types/models';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Select } from '../ui/FormFields';

export function WorkoutProgressCharts({
  sessions,
  weightUnit,
}: {
  sessions: WorkoutSession[];
  weightUnit: string;
}) {
  const todayKey = getLocalDateKey();

  const weekly = useMemo(
    () => computeWeeklyConsistency(sessions, todayKey),
    [sessions, todayKey]
  );

  const exerciseNames = useMemo(() => {
    const names = new Set<string>();
    for (const s of sessions) {
      for (const cs of s.completedSets) {
        if (cs.completed && cs.exerciseName) {
          names.add(cs.exerciseName);
        }
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [sessions]);

  const [selectedExercise, setSelectedExercise] = useState<string>('');

  useEffect(() => {
    if (exerciseNames.length > 0 && !exerciseNames.includes(selectedExercise)) {
      setSelectedExercise(exerciseNames[0]);
    }
  }, [exerciseNames, selectedExercise]);

  const progression = useMemo(
    () => computeExerciseProgression(sessions, selectedExercise),
    [sessions, selectedExercise]
  );

  const usesWeight = progression.some((p) => p.maxWeight > 0);
  const maxMetric = Math.max(
    1,
    ...progression.map((p) => (usesWeight ? p.maxWeight : p.totalReps))
  );

  const weeklyWorkoutsTotal = weekly.reduce((s, d) => s + d.count, 0);
  const weeklyMinTotal = weekly.reduce((s, d) => s + d.minutes, 0);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Weekly Activity Overview */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-lg font-semibold">Weekly Training Consistency</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Rest days are welcome — every session adds gentle momentum.
            </p>
          </div>
          <Badge tone="blush">
            {weeklyWorkoutsTotal} sessions · {weeklyMinTotal}m
          </Badge>
        </div>

        <div className="grid grid-cols-7 gap-2 pt-2 text-center">
          {weekly.map((day) => {
            const active = day.count > 0;
            return (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1.5 rounded-xl py-2.5 px-1"
                style={{
                  background: active ? 'var(--surface-blush-soft)' : 'var(--bg-input)',
                  border: active
                    ? '1px solid var(--accent-blush)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {day.label}
                </span>
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                  style={{
                    background: active ? 'var(--accent-blush)' : 'var(--bg-surface)',
                    color: active ? 'var(--text-on-accent)' : 'var(--text-muted)',
                  }}
                >
                  {day.count > 0 ? day.count : '·'}
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {day.minutes > 0 ? `${day.minutes}m` : 'Rest'}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Exercise Progression Chart */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-lg font-semibold">Exercise Progression</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {usesWeight ? `Peak weight (${weightUnit}) across sessions` : 'Total completed reps across sessions'}
            </p>
          </div>
          {exerciseNames.length > 0 && (
            <Select
              aria-label="Select exercise for progression chart"
              value={selectedExercise}
              onChange={(e) => setSelectedExercise(e.target.value)}
              className="max-w-[200px] text-xs"
            >
              {exerciseNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          )}
        </div>

        {progression.length === 0 ? (
          <p className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Complete and log a workout to plot real strength and repetition progression here.
          </p>
        ) : (
          <div className="space-y-2">
            <svg viewBox="0 0 360 120" className="h-32 w-full overflow-visible">
              <line x1="16" y1="96" x2="344" y2="96" stroke="var(--border-subtle)" strokeWidth="1" />
              {progression.length > 1 && (
                <polyline
                  fill="none"
                  stroke="var(--accent-arcane)"
                  strokeWidth="2"
                  points={progression
                    .map((p, idx) => {
                      const x =
                        16 + (idx / Math.max(1, progression.length - 1)) * 328;
                      const val = usesWeight ? p.maxWeight : p.totalReps;
                      const y = 92 - (val / maxMetric) * 68;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
              )}
              {progression.map((p, idx) => {
                const x =
                  progression.length === 1
                    ? 180
                    : 16 + (idx / Math.max(1, progression.length - 1)) * 328;
                const val = usesWeight ? p.maxWeight : p.totalReps;
                const y = 92 - (val / maxMetric) * 68;
                return (
                  <g key={`${p.date}-${idx}`}>
                    <circle cx={x} cy={y} r="4.5" fill="var(--accent-primary)" />
                    <text
                      x={x}
                      y={y - 9}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--text-primary)"
                    >
                      {val}
                      {usesWeight ? weightUnit : 'r'}
                    </text>
                    <text
                      x={x}
                      y="112"
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="var(--text-muted)"
                    >
                      {p.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </Card>
    </div>
  );
}
