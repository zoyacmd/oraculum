import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Pause,
  Play,
  Plus,
  SkipForward,
  Timer,
} from 'lucide-react';
import type { WorkoutPlan, WorkoutSession } from '../../types/models';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/FormFields';

interface LiveSetState {
  reps: number;
  weight: number;
  restSec: number;
  completed: boolean;
}

export function ActiveWorkoutRunner({
  plan,
  weightUnit,
  onCancel,
  onComplete,
}: {
  plan: WorkoutPlan;
  weightUnit: string;
  onCancel: () => void;
  onComplete: (payload: Omit<WorkoutSession, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}) {
  const [startedAtIso] = useState(() => new Date().toISOString());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [currentExIdx, setCurrentExIdx] = useState(0);
  const [skippedExercises, setSkippedExercises] = useState<Set<number>>(new Set());
  const [sessionNotes, setSessionNotes] = useState('');

  // Dynamic set arrays per exercise so users can also add an extra set mid-workout
  const [exerciseSets, setExerciseSets] = useState<LiveSetState[][]>(() =>
    plan.exercises.map((ex) =>
      ex.sets.map((s) => ({
        reps: s.reps ?? 10,
        weight: s.weight ?? 0,
        restSec: s.restSec ?? 60,
        completed: false,
      }))
    )
  );

  // Rest timer state
  const [restRemainingSec, setRestRemainingSec] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Active workout clock
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [paused]);

  // Live rest timer countdown
  useEffect(() => {
    if (!restRunning || paused) return;
    const t = window.setInterval(() => {
      setRestRemainingSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [restRunning, paused]);

  const totals = useMemo(() => {
    let totalSets = 0;
    let doneSets = 0;
    exerciseSets.forEach((sets) => {
      totalSets += sets.length;
      doneSets += sets.filter((s) => s.completed).length;
    });
    const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
    return { totalSets, doneSets, pct };
  }, [exerciseSets]);

  const currentExercise = plan.exercises[currentExIdx];
  const currentSets = exerciseSets[currentExIdx] ?? [];

  const toggleSetDone = (exIdx: number, setIdx: number) => {
    setExerciseSets((prev) =>
      prev.map((sets, i) => {
        if (i !== exIdx) return sets;
        return sets.map((s, si) => {
          if (si !== setIdx) return s;
          const nextCompleted = !s.completed;
          if (nextCompleted && s.restSec > 0) {
            setRestRemainingSec(s.restSec);
            setRestRunning(true);
          }
          return { ...s, completed: nextCompleted };
        });
      })
    );
  };

  const updateSetNumber = (
    exIdx: number,
    setIdx: number,
    field: 'reps' | 'weight',
    val: number
  ) => {
    setExerciseSets((prev) =>
      prev.map((sets, i) =>
        i === exIdx
          ? sets.map((s, si) => (si === setIdx ? { ...s, [field]: Math.max(0, val) } : s))
          : sets
      )
    );
  };

  const addExtraSet = (exIdx: number) => {
    setExerciseSets((prev) =>
      prev.map((sets, i) => {
        if (i !== exIdx) return sets;
        const last = sets[sets.length - 1] ?? {
          reps: 10,
          weight: 0,
          restSec: 60,
          completed: false,
        };
        return [...sets, { ...last, completed: false }];
      })
    );
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleFinish = async () => {
    const completedSets: WorkoutSession['completedSets'] = [];
    plan.exercises.forEach((ex, exIdx) => {
      const sets = exerciseSets[exIdx] ?? [];
      sets.forEach((s, setIdx) => {
        completedSets.push({
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          setIndex: setIdx + 1,
          reps: s.reps,
          weight: s.weight,
          completed: s.completed,
        });
      });
    });

    await onComplete({
      planId: plan.id,
      planName: plan.name,
      startedAt: startedAtIso,
      finishedAt: new Date().toISOString(),
      durationMin: Math.max(1, Math.round(elapsedSec / 60) || Math.max(5, totals.doneSets * 3)),
      completedSets,
      notes: sessionNotes.trim(),
    });
  };

  return (
    <Card variant="celestial" ornate padding="lg" className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="starlight">Active Session</Badge>
            <Badge tone="arcane">{plan.focus}</Badge>
            <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <Clock className="h-3.5 w-3.5" /> {formatClock(elapsedSec)}
            </span>
          </div>
          <h3 className="font-heading mt-1 text-2xl font-semibold">{plan.name}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? 'Resume' : 'Pause'}
          </Button>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Discard
          </Button>
          <Button variant="primary" size="sm" onClick={handleFinish}>
            Finish & Save (+40 XP)
          </Button>
        </div>
      </div>

      {/* Overall Workout Progress Bar */}
      <div>
        <div className="mb-1.5 flex justify-between text-xs">
          <span style={{ color: 'var(--text-secondary)' }}>
            Progress: <strong>{totals.doneSets}</strong> of <strong>{totals.totalSets}</strong> sets completed
          </span>
          <span style={{ color: 'var(--accent-primary)' }}>{totals.pct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${totals.pct}%`,
              background: 'linear-gradient(90deg, var(--accent-arcane), var(--accent-primary))',
            }}
          />
        </div>
      </div>

      {/* Rest Timer Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5"
        style={{
          background:
            restRunning || restRemainingSec > 0
              ? 'rgba(155, 134, 207, 0.16)'
              : 'var(--bg-input)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2 text-xs">
          <Timer className="h-4 w-4" style={{ color: 'var(--accent-arcane)' }} />
          <span>
            Rest Timer:{' '}
            <strong className="font-display text-sm" style={{ color: 'var(--accent-primary)' }}>
              {formatClock(restRemainingSec)}
            </strong>
          </span>
          {restRunning && <Badge tone="arcane">Resting</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const base = currentSets[0]?.restSec || 60;
              setRestRemainingSec((r) => (r > 0 ? r : base));
              setRestRunning((v) => !v);
            }}
          >
            {restRunning ? 'Pause Rest' : 'Start Rest'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setRestRemainingSec((r) => r + 15)}
          >
            +15s
          </Button>
          {restRemainingSec > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setRestRunning(false);
                setRestRemainingSec(0);
              }}
            >
              Skip Rest
            </Button>
          )}
        </div>
      </div>

      {/* Exercise Navigation Strip */}
      <div className="flex flex-wrap gap-1.5">
        {plan.exercises.map((ex, idx) => {
          const sets = exerciseSets[idx] ?? [];
          const allDone = sets.length > 0 && sets.every((s) => s.completed);
          const skipped = skippedExercises.has(idx);
          const active = idx === currentExIdx;
          return (
            <button
              key={`${ex.exerciseId}-${idx}`}
              type="button"
              onClick={() => setCurrentExIdx(idx)}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all"
              style={{
                background: active ? 'var(--bg-surface)' : 'var(--bg-input)',
                border: active
                  ? '1px solid var(--accent-primary)'
                  : '1px solid var(--border-subtle)',
                opacity: skipped ? 0.5 : 1,
              }}
            >
              {allDone && <CheckCircle2 className="h-3.5 w-3.5 text-[#DFC98A]" />}
              <span>
                {idx + 1}. {ex.exerciseName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Current Exercise Detail Card */}
      {currentExercise && (
        <div
          className="space-y-3 rounded-xl p-4"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="font-heading text-xl font-semibold">
                {currentExercise.exerciseName}
              </h4>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {currentExercise.notes || 'Log actual reps and weights performed for each set.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                icon={<SkipForward className="h-3.5 w-3.5" />}
                onClick={() => {
                  setSkippedExercises((prev) => new Set(prev).add(currentExIdx));
                  if (currentExIdx + 1 < plan.exercises.length) {
                    setCurrentExIdx(currentExIdx + 1);
                  }
                }}
              >
                Skip Exercise
              </Button>
              {currentExIdx + 1 < plan.exercises.length && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setCurrentExIdx(currentExIdx + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-[54px_1fr_1fr_auto] gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <span>Set</span>
              <span>Reps</span>
              <span>Weight ({weightUnit})</span>
              <span>Status</span>
            </div>

            {currentSets.map((setItem, sIdx) => (
              <div
                key={sIdx}
                className="grid grid-cols-[54px_1fr_1fr_auto] items-center gap-2 rounded-lg p-1.5"
                style={{
                  background: setItem.completed ? 'rgba(223, 201, 138, 0.08)' : 'transparent',
                }}
              >
                <span className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  Set {sIdx + 1}
                </span>
                <Input
                  type="number"
                  min="0"
                  aria-label={`Set ${sIdx + 1} reps`}
                  value={setItem.reps}
                  onChange={(e) =>
                    updateSetNumber(currentExIdx, sIdx, 'reps', Number(e.target.value) || 0)
                  }
                  className="py-1 text-xs"
                />
                <Input
                  type="number"
                  min="0"
                  step="0.5"
                  aria-label={`Set ${sIdx + 1} weight`}
                  value={setItem.weight}
                  onChange={(e) =>
                    updateSetNumber(currentExIdx, sIdx, 'weight', Number(e.target.value) || 0)
                  }
                  className="py-1 text-xs"
                />
                <Button
                  size="sm"
                  variant={setItem.completed ? 'primary' : 'secondary'}
                  onClick={() => toggleSetDone(currentExIdx, sIdx)}
                >
                  {setItem.completed ? 'Done ✓' : 'Complete'}
                </Button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => addExtraSet(currentExIdx)}
            >
              Add Extra Set
            </Button>
            <Input
              placeholder="Session notes (how did energy or form feel?)"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              className="max-w-sm py-1 text-xs"
            />
          </div>
        </div>
      )}
    </Card>
  );
}
