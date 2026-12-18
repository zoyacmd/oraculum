import assert from 'node:assert/strict';
import {
  computeExerciseProgression,
  computeSessionStats,
  computeWeeklyConsistency,
} from '../sanctuaryMath.ts';
import type { WorkoutSession } from '../../types/models.ts';

const sessions: WorkoutSession[] = [
  {
    id: 'ws1',
    planId: 'p1',
    planName: 'Upper & Lower Mix',
    startedAt: '2026-12-14T17:30:00.000Z',
    finishedAt: '2026-12-14T18:05:00.000Z',
    durationMin: 35,
    completedSets: [
      { exerciseId: 'e1', exerciseName: 'Dumbbell Squat', setIndex: 1, reps: 12, weight: 5, completed: true },
      { exerciseId: 'e1', exerciseName: 'Dumbbell Squat', setIndex: 2, reps: 10, weight: 7.5, completed: true },
      { exerciseId: 'e1', exerciseName: 'Dumbbell Squat', setIndex: 3, reps: 8, weight: 10, completed: false },
    ],
    notes: '',
    createdAt: '2026-12-14T18:05:00.000Z',
    updatedAt: '2026-12-14T18:05:00.000Z',
  },
  {
    id: 'ws2',
    planId: 'p1',
    planName: 'Upper & Lower Mix',
    startedAt: '2026-12-16T17:30:00.000Z',
    finishedAt: '2026-12-16T18:00:00.000Z',
    durationMin: 30,
    completedSets: [
      { exerciseId: 'e1', exerciseName: 'Dumbbell Squat', setIndex: 1, reps: 12, weight: 7.5, completed: true },
      { exerciseId: 'e1', exerciseName: 'Dumbbell Squat', setIndex: 2, reps: 10, weight: 10, completed: true },
      { exerciseId: 'e1', exerciseName: 'Dumbbell Squat', setIndex: 3, reps: 8, weight: 12.5, completed: true },
    ],
    notes: '',
    createdAt: '2026-12-16T18:00:00.000Z',
    updatedAt: '2026-12-16T18:00:00.000Z',
  },
];

const stats1 = computeSessionStats(sessions[0]);
assert.equal(stats1.totalSets, 3);
assert.equal(stats1.completedSets, 2);
assert.equal(stats1.totalReps, 22);
assert.equal(stats1.totalVolume, 135); // (12*5) + (10*7.5)
assert.equal(stats1.completionPct, 67);

const prog = computeExerciseProgression(sessions, 'Dumbbell Squat');
assert.equal(prog.length, 2);
assert.equal(prog[0].maxWeight, 7.5);
assert.equal(prog[1].maxWeight, 12.5);
assert.equal(prog[1].totalReps, 30);

const weekly = computeWeeklyConsistency(sessions, '2026-12-16');
assert.equal(weekly.length, 7);
assert.equal(weekly.find((d) => d.dateKey === '2026-12-14')?.count, 1);
assert.equal(weekly.find((d) => d.dateKey === '2026-12-16')?.minutes, 30);
assert.equal(weekly.find((d) => d.dateKey === '2026-12-15')?.count, 0);

console.log('All Sanctuary workout builder unit tests passed.');
