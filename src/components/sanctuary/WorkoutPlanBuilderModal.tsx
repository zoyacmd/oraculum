import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Search, Trash2 } from 'lucide-react';
import type { Exercise, WorkoutExerciseTarget, WorkoutPlan } from '../../types/models';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../ui/FormFields';
import { Modal } from '../ui/Modal';

const FOCUS_PRESETS = [
  'Full Body',
  'Upper Body',
  'Lower Body',
  'Push Day',
  'Pull Day',
  'Leg Day',
  'Core',
  'Cardio',
  'Mobility',
];

export function WorkoutPlanBuilderModal({
  open,
  onClose,
  initialPlan,
  exercises,
  weightUnit,
  onSavePlan,
  onCreateCustomExercise,
}: {
  open: boolean;
  onClose: () => void;
  initialPlan: WorkoutPlan | null;
  exercises: Exercise[];
  weightUnit: string;
  onSavePlan: (plan: {
    id?: string;
    name: string;
    focus: string;
    description: string;
    exercises: WorkoutExerciseTarget[];
  }) => Promise<void>;
  onCreateCustomExercise: (input: {
    name: string;
    category: string;
    muscleGroup: string;
    equipment: string;
  }) => Promise<Exercise>;
}) {
  const [planName, setPlanName] = useState('');
  const [planFocus, setPlanFocus] = useState('Full Body');
  const [planDesc, setPlanDesc] = useState('');
  const [planExercises, setPlanExercises] = useState<WorkoutExerciseTarget[]>([]);
  const [libSearch, setLibSearch] = useState('');
  const [libCategory, setLibCategory] = useState('ALL');
  const [showCustomEx, setShowCustomEx] = useState(false);
  const [customExName, setCustomExName] = useState('');
  const [customExCat, setCustomExCat] = useState('Upper Body');
  const [customExEquip, setCustomExEquip] = useState('Dumbbells');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (initialPlan) {
      setPlanName(initialPlan.name);
      setPlanFocus(initialPlan.focus || 'Full Body');
      setPlanDesc(initialPlan.description || '');
      setPlanExercises(
        initialPlan.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) => ({
            reps: s.reps ?? 10,
            weight: s.weight ?? 0,
            durationSec: s.durationSec,
            restSec: s.restSec ?? 60,
          })),
        }))
      );
    } else {
      setPlanName('');
      setPlanFocus('Full Body');
      setPlanDesc('');
      setPlanExercises([]);
    }
  }, [open, initialPlan]);

  const categories = useMemo(
    () => Array.from(new Set(exercises.map((e) => e.category))).sort(),
    [exercises]
  );

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (libCategory !== 'ALL' && ex.category !== libCategory) return false;
      if (q) {
        const hay = `${ex.name} ${ex.muscleGroup} ${ex.equipment} ${ex.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exercises, libSearch, libCategory]);

  const addExerciseToPlan = (ex: Exercise) => {
    setPlanExercises((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        exerciseName: ex.name,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        sets: [
          { reps: 12, weight: 0, restSec: 60 },
          { reps: 10, weight: 0, restSec: 60 },
          { reps: 8, weight: 0, restSec: 60 },
        ],
        notes: '',
      },
    ]);
  };

  const moveExercise = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= planExercises.length) return;
    const copy = [...planExercises];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setPlanExercises(copy);
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'reps' | 'weight' | 'restSec',
    val: number
  ) => {
    setPlanExercises((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx) return item;
        return {
          ...item,
          sets: item.sets.map((s, si) => (si === setIdx ? { ...s, [field]: Math.max(0, val) } : s)),
        };
      })
    );
  };

  const addSet = (exIdx: number) => {
    setPlanExercises((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx) return item;
        const last = item.sets[item.sets.length - 1] ?? { reps: 10, weight: 0, restSec: 60 };
        return { ...item, sets: [...item.sets, { ...last }] };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setPlanExercises((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx || item.sets.length <= 1) return item;
        return { ...item, sets: item.sets.filter((_, si) => si !== setIdx) };
      })
    );
  };

  const moveSet = (exIdx: number, setIdx: number, dir: -1 | 1) => {
    setPlanExercises((prev) =>
      prev.map((item, i) => {
        if (i !== exIdx) return item;
        const target = setIdx + dir;
        if (target < 0 || target >= item.sets.length) return item;
        const copy = [...item.sets];
        [copy[setIdx], copy[target]] = [copy[target], copy[setIdx]];
        return { ...item, sets: copy };
      })
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialPlan ? `Edit Workout: ${initialPlan.name}` : 'Custom Workout Plan Builder'}
      subtitle="Configure exercises, individual per-set reps and weights, and rest intervals."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
        {/* Plan Name & Focus */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="wb-name">Plan Name</FieldLabel>
            <Input
              id="wb-name"
              placeholder="e.g. Push Day or Lower Body A"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="wb-focus">Training Focus</FieldLabel>
            <Input
              id="wb-focus"
              placeholder="Custom focus..."
              value={planFocus}
              onChange={(e) => setPlanFocus(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FOCUS_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setPlanFocus(preset)}
              className="cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] transition-colors"
              style={{
                background:
                  planFocus === preset ? 'var(--accent-primary)' : 'var(--bg-input)',
                color: planFocus === preset ? 'var(--text-on-accent)' : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {preset}
            </button>
          ))}
        </div>

        <div>
          <FieldLabel htmlFor="wb-desc">Description / Notes</FieldLabel>
          <Textarea
            id="wb-desc"
            rows={2}
            placeholder="Optional session goals or warm-up cues..."
            value={planDesc}
            onChange={(e) => setPlanDesc(e.target.value)}
          />
        </div>

        {/* Exercise Picker */}
        <div
          className="space-y-3 rounded-xl p-3.5"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Add Exercises from Library ({filteredLibrary.length})
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowCustomEx((v) => !v)}
              icon={<Plus className="h-3.5 w-3.5" />}
            >
              {showCustomEx ? 'Hide Custom Form' : 'Quick Custom Exercise'}
            </Button>
          </div>

          {showCustomEx && (
            <div
              className="grid gap-2 rounded-lg p-2.5 sm:grid-cols-4"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}
            >
              <Input
                placeholder="Exercise name"
                value={customExName}
                onChange={(e) => setCustomExName(e.target.value)}
              />
              <Select value={customExCat} onChange={(e) => setCustomExCat(e.target.value)}>
                <option>Upper Body</option>
                <option>Lower Body</option>
                <option>Core</option>
                <option>Cardio</option>
                <option>Full Body</option>
                <option>Mobility</option>
                <option>Stretching</option>
              </Select>
              <Input
                placeholder="Equipment"
                value={customExEquip}
                onChange={(e) => setCustomExEquip(e.target.value)}
              />
              <Button
                size="sm"
                variant="primary"
                onClick={async () => {
                  if (!customExName.trim()) return;
                  const created = await onCreateCustomExercise({
                    name: customExName.trim(),
                    category: customExCat,
                    muscleGroup: customExCat,
                    equipment: customExEquip.trim() || 'Bodyweight only',
                  });
                  addExerciseToPlan(created);
                  setCustomExName('');
                  setShowCustomEx(false);
                }}
              >
                Create & Add
              </Button>
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 opacity-55" />
              <Input
                placeholder="Search exercise, muscle, or equipment..."
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                className="pl-8 text-xs"
              />
            </div>
            <Select
              aria-label="Filter exercise category"
              value={libCategory}
              onChange={(e) => setLibCategory(e.target.value)}
              className="text-xs"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {filteredLibrary.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => addExerciseToPlan(ex)}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-xs transition-colors hover:bg-white/10"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                + {ex.name}{' '}
                <span className="opacity-60">({ex.equipment})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Exercises + Per-Set Builder */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Configured Exercises ({planExercises.length})
            </span>
          </div>

          {planExercises.length === 0 ? (
            <p className="rounded-xl p-4 text-center text-xs" style={{ background: 'var(--bg-input)', color: 'var(--text-muted)' }}>
              Select exercises above to configure their sets, repetitions, weights, and rest times.
            </p>
          ) : (
            planExercises.map((item, exIdx) => (
              <div
                key={`${item.exerciseId}-${exIdx}`}
                className="space-y-3 rounded-xl p-4"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-brass)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">
                        {exIdx + 1}. {item.exerciseName}
                      </span>
                      {item.equipment && <Badge>{item.equipment}</Badge>}
                    </div>
                    {item.muscleGroup && (
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.muscleGroup}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Move exercise up"
                      disabled={exIdx === 0}
                      onClick={() => moveExercise(exIdx, -1)}
                      className="cursor-pointer rounded p-1 hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move exercise down"
                      disabled={exIdx === planExercises.length - 1}
                      onClick={() => moveExercise(exIdx, 1)}
                      className="cursor-pointer rounded p-1 hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove exercise"
                      onClick={() =>
                        setPlanExercises((prev) => prev.filter((_, idx) => idx !== exIdx))
                      }
                      className="cursor-pointer rounded p-1 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Per-set rows */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-[54px_1fr_1fr_1fr_auto] gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    <span>Set</span>
                    <span>Reps</span>
                    <span>Weight ({weightUnit})</span>
                    <span>Rest (sec)</span>
                    <span>Order</span>
                  </div>
                  {item.sets.map((s, setIdx) => (
                    <div
                      key={setIdx}
                      className="grid grid-cols-[54px_1fr_1fr_1fr_auto] items-center gap-2"
                    >
                      <span className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                        Set {setIdx + 1}
                      </span>
                      <Input
                        type="number"
                        min="0"
                        aria-label={`${item.exerciseName} set ${setIdx + 1} reps`}
                        value={s.reps ?? 10}
                        onChange={(e) =>
                          updateSetField(exIdx, setIdx, 'reps', Number(e.target.value) || 0)
                        }
                        className="py-1 text-xs"
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.5"
                        aria-label={`${item.exerciseName} set ${setIdx + 1} weight`}
                        value={s.weight ?? 0}
                        onChange={(e) =>
                          updateSetField(exIdx, setIdx, 'weight', Number(e.target.value) || 0)
                        }
                        className="py-1 text-xs"
                      />
                      <Input
                        type="number"
                        min="0"
                        step="5"
                        aria-label={`${item.exerciseName} set ${setIdx + 1} rest seconds`}
                        value={s.restSec ?? 60}
                        onChange={(e) =>
                          updateSetField(exIdx, setIdx, 'restSec', Number(e.target.value) || 0)
                        }
                        className="py-1 text-xs"
                      />
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          aria-label="Move set up"
                          disabled={setIdx === 0}
                          onClick={() => moveSet(exIdx, setIdx, -1)}
                          className="cursor-pointer rounded p-1 hover:bg-white/10 disabled:opacity-25"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move set down"
                          disabled={setIdx === item.sets.length - 1}
                          onClick={() => moveSet(exIdx, setIdx, 1)}
                          className="cursor-pointer rounded p-1 hover:bg-white/10 disabled:opacity-25"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove set"
                          disabled={item.sets.length <= 1}
                          onClick={() => removeSet(exIdx, setIdx)}
                          className="cursor-pointer rounded p-1 hover:bg-white/10 disabled:opacity-25"
                          style={{ color: 'var(--accent-blush)' }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Copy className="h-3 w-3" />}
                    onClick={() => addSet(exIdx)}
                  >
                    + Add Set
                  </Button>
                  <Input
                    placeholder="Exercise note (optional)..."
                    value={item.notes}
                    onChange={(e) =>
                      setPlanExercises((prev) =>
                        prev.map((it, i) => (i === exIdx ? { ...it, notes: e.target.value } : it))
                      )
                    }
                    className="max-w-xs py-1 text-xs"
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {errorMsg && (
          <p className="text-xs" style={{ color: 'var(--accent-blush)' }}>
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={async () => {
              if (!planName.trim()) {
                setErrorMsg('Please enter a name for this workout plan.');
                return;
              }
              if (planExercises.length === 0) {
                setErrorMsg('Add at least one exercise before saving.');
                return;
              }
              await onSavePlan({
                id: initialPlan?.id,
                name: planName.trim(),
                focus: planFocus.trim() || 'Custom',
                description: planDesc.trim(),
                exercises: planExercises,
              });
              onClose();
            }}
          >
            {initialPlan ? 'Update Workout Plan' : 'Save Workout Plan'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
