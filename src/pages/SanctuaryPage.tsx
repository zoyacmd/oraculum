import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Copy,
  Dumbbell,
  HeartPulse,
  Moon,
  Pencil,
  Play,
  Plus,
  Ruler,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { almanacRepository } from '../data/repositories/almanacRepository';
import { sanctuaryRepository } from '../data/repositories/sanctuaryRepository';
import { computeSessionStats } from '../data/sanctuaryMath';
import { getLocalDateKey } from '../data/treasuryCalculations';
import type {
  BodyMeasurement,
  CalendarEvent,
  Exercise,
  MenstrualRecord,
  SkincareRoutine,
  SleepRecord,
  WorkoutPlan,
  WorkoutSession,
} from '../types/models';
import { RealmAtmosphereArt } from '../components/celestial/CelestialArt';
import { HydrationWidget } from '../components/observatory/HydrationWidget';
import { StepsWidget } from '../components/observatory/StepsWidget';
import { ActiveWorkoutRunner } from '../components/sanctuary/ActiveWorkoutRunner';
import { WorkoutPlanBuilderModal } from '../components/sanctuary/WorkoutPlanBuilderModal';
import { WorkoutProgressCharts } from '../components/sanctuary/WorkoutProgressCharts';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FieldLabel, Input, Select } from '../components/ui/FormFields';
import { Modal } from '../components/ui/Modal';
import { Tabs, type TabItem } from '../components/ui/Tabs';

type SanctuaryTab = 'workouts' | 'wellbeing' | 'measurements' | 'skincare';

const TABS: TabItem<SanctuaryTab>[] = [
  { id: 'workouts', label: 'Workouts & Library', icon: <Dumbbell className="h-3.5 w-3.5" /> },
  { id: 'wellbeing', label: 'Hydration, Sleep & Steps', icon: <HeartPulse className="h-3.5 w-3.5" /> },
  { id: 'measurements', label: 'Measurements', icon: <Ruler className="h-3.5 w-3.5" /> },
  { id: 'skincare', label: 'Skincare & Cycle', icon: <Sparkles className="h-3.5 w-3.5" /> },
];

export function SanctuaryPage() {
  const { settings, refreshProfile } = useApp();
  const { showToast } = useToast();
  const todayKey = getLocalDateKey();
  const weightUnit = settings?.units.weight ?? 'kg';
  const lengthUnit = settings?.units.length ?? 'cm';

  const [activeTab, setActiveTab] = useState<SanctuaryTab>('workouts');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [scheduledWorkouts, setScheduledWorkouts] = useState<CalendarEvent[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [sleepRecords, setSleepRecords] = useState<SleepRecord[]>([]);
  const [skincare, setSkincare] = useState<SkincareRoutine[]>([]);
  const [cycles, setCycles] = useState<MenstrualRecord[]>([]);

  // Active live workout runner state
  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);

  // Custom workout builder modal
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);

  // Schedule workout modal
  const [schedulePlanTarget, setSchedulePlanTarget] = useState<WorkoutPlan | null>(null);
  const [scheduleDate, setScheduleDate] = useState(todayKey);
  const [scheduleTime, setScheduleTime] = useState('17:30');

  // Exercise library filter & custom exercise form
  const [exSearch, setExSearch] = useState('');
  const [exCatFilter, setExCatFilter] = useState('ALL');
  const [exEquipFilter, setExEquipFilter] = useState('ALL');
  const [exName, setExName] = useState('');
  const [exCategory, setExCategory] = useState('Upper Body');
  const [exMuscle, setExMuscle] = useState('');
  const [exEquip, setExEquip] = useState('Bodyweight only');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  // Measurements form
  const [measLabel, setMeasLabel] = useState('Weight');
  const [measVal, setMeasVal] = useState('');
  const [measDate, setMeasDate] = useState(todayKey);
  const [measNotes, setMeasNotes] = useState('');

  // Sleep form
  const [sleepStart, setSleepStart] = useState('23:00');
  const [wakeUp, setWakeUp] = useState('07:00');
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(4);

  // Skincare & Cycle
  const [prodDraft, setProdDraft] = useState<Record<string, string>>({});
  const [cycStart, setCycStart] = useState(todayKey);
  const [cycEnd, setCycEnd] = useState('');
  const [cycSymptoms, setCycSymptoms] = useState('');

  const loadAll = useCallback(async () => {
    const [exs, pls, sess, sched, meas, slps, skins, cycs] = await Promise.all([
      sanctuaryRepository.listExercises(),
      sanctuaryRepository.listWorkoutPlans(),
      sanctuaryRepository.listWorkoutSessions(),
      sanctuaryRepository.listScheduledWorkouts(),
      sanctuaryRepository.listMeasurements(),
      sanctuaryRepository.listSleepRecords(),
      sanctuaryRepository.listSkincareRoutines(),
      sanctuaryRepository.listMenstrualRecords(),
    ]);
    setExercises(exs);
    setPlans(pls);
    setSessions(sess);
    setScheduledWorkouts(sched);
    setMeasurements(meas);
    setSleepRecords(slps);
    setSkincare(skins);
    setCycles(cycs);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startLiveWorkout = (plan: WorkoutPlan) => {
    setActivePlan(plan);
  };

  const equipmentOptions = useMemo(
    () => Array.from(new Set(exercises.map((e) => e.equipment))).sort(),
    [exercises]
  );

  const filteredExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (exCatFilter !== 'ALL' && ex.category !== exCatFilter) return false;
      if (exEquipFilter !== 'ALL' && ex.equipment !== exEquipFilter) return false;
      if (q) {
        const hay = `${ex.name} ${ex.muscleGroup} ${ex.equipment} ${ex.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exercises, exSearch, exCatFilter, exEquipFilter]);

  const upcomingScheduled = useMemo(
    () => scheduledWorkouts.filter((ev) => !ev.completed && ev.startAt.slice(0, 10) >= todayKey),
    [scheduledWorkouts, todayKey]
  );

  const calcSleepHours = (start: string, end: string): number => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) diff += 24 * 60;
    return Math.round((diff / 60) * 10) / 10;
  };

  const measurementSeries = useMemo(() => {
    return measurements
      .filter((m) => m.metricLabel === measLabel)
      .slice(0, 12)
      .reverse();
  }, [measurements, measLabel]);

  return (
    <div className="animate-fade-in space-y-6">
      <div
        className="watercolor-wash-hero watercolor-paper stardust-overlay rounded-2xl border p-6 sm:p-7"
        style={{ borderColor: 'var(--border-brass)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="blush">Fitness & Wellbeing</Badge>
            <h2 className="font-heading mt-1.5 text-2xl font-semibold sm:text-3xl">
              The Sanctuary
            </h2>
            <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Build custom workout plans with per-set reps and weights, schedule training days on your Almanac, and track strength, sleep, hydration, and body measurements.
            </p>
          </div>
          <RealmAtmosphereArt kind="sanctuary" className="hidden sm:block" />
        </div>
      </div>

      <Tabs items={TABS} active={activeTab} onChange={setActiveTab} />

      {/* WORKOUTS TAB */}
      {activeTab === 'workouts' && (
        <div className="space-y-6">
          {activePlan ? (
            <ActiveWorkoutRunner
              plan={activePlan}
              weightUnit={weightUnit}
              onCancel={() => setActivePlan(null)}
              onComplete={async (payload) => {
                await sanctuaryRepository.saveWorkoutSession(payload);
                setActivePlan(null);
                await loadAll();
                await refreshProfile();
                showToast('Workout completed and synced to Almanac (+40 XP).', 'success');
              }}
            />
          ) : (
            <>
              <WorkoutProgressCharts sessions={sessions} weightUnit={weightUnit} />

              {/* Upcoming Scheduled Workouts (Almanac Linked) */}
              {upcomingScheduled.length > 0 && (
                <Card variant="celestial" padding="md" className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
                      Scheduled in The Almanac ({upcomingScheduled.length})
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {upcomingScheduled.slice(0, 6).map((ev) => {
                      const linkedPlan = plans.find((p) => p.id === ev.workoutPlanId);
                      return (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{ev.title}</div>
                            <div style={{ color: 'var(--text-muted)' }}>
                              {ev.startAt.slice(0, 10)} · {ev.startAt.slice(11, 16) || 'Anytime'}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {linkedPlan && (
                              <Button size="sm" variant="primary" onClick={() => startLiveWorkout(linkedPlan)}>
                                Start
                              </Button>
                            )}
                            <button
                              type="button"
                              aria-label="Remove scheduled workout"
                              onClick={async () => {
                                await almanacRepository.deleteEvent(ev.id);
                                await loadAll();
                              }}
                              className="cursor-pointer rounded p-1 hover:bg-white/10"
                              style={{ color: 'var(--accent-blush)' }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Workout Plans + History */}
                <Card variant="midnight" padding="lg" className="space-y-4 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-xl font-semibold">Workout Plans</h3>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Customise exercises, individual sets, weights, and rest intervals.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setEditingPlan(null);
                        setBuilderOpen(true);
                      }}
                    >
                      New Plan
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {plans.map((plan) => (
                      <div
                        key={plan.id}
                        className="rounded-xl p-4"
                        style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{plan.name}</span>
                              <Badge tone="arcane">{plan.focus}</Badge>
                            </div>
                            <div className="mt-1.5 space-y-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                              {plan.exercises.map((e, i) => (
                                <div key={`${e.exerciseId}-${i}`}>
                                  <span style={{ color: 'var(--text-secondary)' }}>{e.exerciseName}:</span>{' '}
                                  {e.sets
                                    .map((s) =>
                                      s.weight && s.weight > 0
                                        ? `${s.reps ?? 10}×${s.weight}${weightUnit}`
                                        : `${s.reps ?? 10} reps`
                                    )
                                    .join(', ')}
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <Button
                              size="sm"
                              variant="primary"
                              icon={<Play className="h-3 w-3" />}
                              onClick={() => startLiveWorkout(plan)}
                            >
                              Start
                            </Button>
                            <button
                              type="button"
                              title="Edit plan"
                              aria-label={`Edit ${plan.name}`}
                              onClick={() => {
                                setEditingPlan(plan);
                                setBuilderOpen(true);
                              }}
                              className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Duplicate plan"
                              aria-label={`Duplicate ${plan.name}`}
                              onClick={async () => {
                                await sanctuaryRepository.saveWorkoutPlan({
                                  name: `${plan.name} (Copy)`,
                                  focus: plan.focus,
                                  description: plan.description,
                                  exercises: plan.exercises,
                                  isTemplate: false,
                                });
                                await loadAll();
                                showToast(`Duplicated "${plan.name}".`, 'info');
                              }}
                              className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Schedule to Almanac"
                              aria-label={`Schedule ${plan.name}`}
                              onClick={() => {
                                setScheduleDate(todayKey);
                                setSchedulePlanTarget(plan);
                              }}
                              className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await sanctuaryRepository.deleteWorkoutPlan(plan.id);
                                await loadAll();
                              }}
                              className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                              style={{ color: 'var(--accent-blush)' }}
                              aria-label={`Delete ${plan.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Workout History with Expandable Per-Set Logs */}
                  <div className="border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Workout History ({sessions.length})
                    </h4>
                    {sessions.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        No sessions logged yet. Start any plan above to record sets, reps, weights, and progression.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {sessions.slice(0, 8).map((s) => {
                          const stats = computeSessionStats(s);
                          const expanded = expandedSessionId === s.id;
                          return (
                            <div
                              key={s.id}
                              className="rounded-lg px-3 py-2"
                              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedSessionId(expanded ? null : s.id)}
                                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                              >
                                <span>
                                  <strong>{s.planName}</strong> · {stats.completedSets}/{stats.totalSets} sets · {s.durationMin}m
                                  {stats.totalVolume > 0 ? ` · ${stats.totalVolume} ${weightUnit} vol` : ''}
                                </span>
                                <span style={{ color: 'var(--text-muted)' }}>{s.startedAt.slice(0, 10)}</span>
                              </button>
                              {expanded && (
                                <div className="mt-2 space-y-1 border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                                  {s.completedSets.map((cs, i) => (
                                    <div key={i} className="flex justify-between text-[11px]" style={{ color: cs.completed ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                                      <span>{cs.exerciseName} — Set {cs.setIndex}</span>
                                      <span>
                                        {cs.reps ?? 0} reps × {cs.weight ?? 0} {weightUnit}{' '}
                                        {cs.completed ? '✓' : '(skipped)'}
                                      </span>
                                    </div>
                                  ))}
                                  {s.notes && (
                                    <p className="pt-1 italic opacity-80">Note: {s.notes}</p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </Card>

                {/* Exercise Library */}
                <Card variant="midnight" padding="lg" className="space-y-4 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-xl font-semibold">Exercise Library ({exercises.length})</h3>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!exName.trim()) return;
                      await sanctuaryRepository.addCustomExercise({
                        name: exName.trim(),
                        category: exCategory,
                        muscleGroup: exMuscle.trim() || exCategory,
                        description: 'Custom exercise',
                        equipment: exEquip.trim() || 'Bodyweight only',
                        instructions: '',
                        difficulty: 'beginner',
                        exerciseType: exCategory === 'Cardio' ? 'cardio' : exCategory === 'Mobility' ? 'mobility' : exCategory === 'Core' ? 'core' : 'strength',
                      });
                      setExName('');
                      setExMuscle('');
                      await loadAll();
                      showToast('Added exercise to library.', 'success');
                    }}
                    className="space-y-2 rounded-xl p-3"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <Input placeholder="Add custom exercise name..." value={exName} onChange={(e) => setExName(e.target.value)} required />
                    <div className="grid grid-cols-3 gap-2">
                      <Select value={exCategory} onChange={(e) => setExCategory(e.target.value)}>
                        <option>Upper Body</option>
                        <option>Lower Body</option>
                        <option>Core</option>
                        <option>Cardio</option>
                        <option>Full Body</option>
                        <option>Mobility</option>
                        <option>Stretching</option>
                      </Select>
                      <Input value={exMuscle} onChange={(e) => setExMuscle(e.target.value)} placeholder="Muscle group" />
                      <Input value={exEquip} onChange={(e) => setExEquip(e.target.value)} placeholder="Equipment" />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" className="w-full">
                      Add Custom Exercise
                    </Button>
                  </form>

                  {/* Search & Filters */}
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 opacity-55" />
                      <Input
                        placeholder="Search exercises or muscle groups..."
                        value={exSearch}
                        onChange={(e) => setExSearch(e.target.value)}
                        className="pl-8 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Select aria-label="Filter muscle category" value={exCatFilter} onChange={(e) => setExCatFilter(e.target.value)} className="text-xs">
                        <option value="ALL">All Groups</option>
                        <option>Upper Body</option>
                        <option>Lower Body</option>
                        <option>Core</option>
                        <option>Cardio</option>
                        <option>Full Body</option>
                        <option>Mobility</option>
                        <option>Stretching</option>
                      </Select>
                      <Select aria-label="Filter equipment" value={exEquipFilter} onChange={(e) => setExEquipFilter(e.target.value)} className="text-xs">
                        <option value="ALL">All Equipment</option>
                        {equipmentOptions.map((eq) => (
                          <option key={eq} value={eq}>
                            {eq}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                    {filteredExercises.map((ex) => (
                      <div key={ex.id} className="rounded-lg p-2.5 text-xs" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span>{ex.name}</span>
                          <Badge>{ex.category}</Badge>
                        </div>
                        <div className="mt-0.5 opacity-80">{ex.muscleGroup} · {ex.equipment}</div>
                        {ex.instructions && (
                          <div className="mt-1 text-[11px] opacity-65">{ex.instructions}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {/* HYDRATION, STEPS & SLEEP TAB */}
      {activeTab === 'wellbeing' && (
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <HydrationWidget onHydrationChange={refreshProfile} />
            <StepsWidget onStepsChange={refreshProfile} />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Sleep Tracker */}
            <Card variant="midnight" padding="lg" className="space-y-4">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4" style={{ color: 'var(--accent-arcane)' }} />
                <h3 className="font-heading text-xl font-semibold">Sleep Log</h3>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const hrs = calcSleepHours(sleepStart, wakeUp);
                  await sanctuaryRepository.addSleepRecord({
                    date: todayKey,
                    sleepStart,
                    wakeUp,
                    durationHours: hrs,
                    quality: sleepQuality,
                    notes: '',
                  });
                  await loadAll();
                  showToast(`Logged ${hrs} hours of sleep.`, 'success');
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <FieldLabel htmlFor="slp-start">Bedtime</FieldLabel>
                    <Input id="slp-start" type="time" value={sleepStart} onChange={(e) => setSleepStart(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel htmlFor="slp-wake">Wake</FieldLabel>
                    <Input id="slp-wake" type="time" value={wakeUp} onChange={(e) => setWakeUp(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel htmlFor="slp-q">Quality (1-5)</FieldLabel>
                    <Select id="slp-q" value={String(sleepQuality)} onChange={(e) => setSleepQuality(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} / 5</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <Button type="submit" size="sm" variant="primary">
                  Log Sleep ({calcSleepHours(sleepStart, wakeUp)}h)
                </Button>
              </form>
              <div className="space-y-1.5 text-xs">
                {sleepRecords.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex justify-between rounded-lg px-3 py-2" style={{ background: 'var(--bg-input)' }}>
                    <span>{r.date} · {r.sleepStart}–{r.wakeUp}</span>
                    <span><strong>{r.durationHours}h</strong> ({r.quality}/5)</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Recent Sleep Trend */}
            <Card variant="midnight" padding="lg" className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-arcane)' }}>
                  Recent Sleep Hours
                </span>
                <span style={{ color: 'var(--text-muted)' }}>
                  {sleepRecords.length === 0 ? 'No entries yet' : `Last ${Math.min(7, sleepRecords.length)} entries`}
                </span>
              </div>
              {sleepRecords.length === 0 ? (
                <p className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  Log sleep sessions on the left to visualise nightly rest hours.
                </p>
              ) : (
                <div className="grid grid-cols-7 gap-1.5 pt-2 text-center text-[10px]">
                  {sleepRecords.slice(0, 7).reverse().map((r) => (
                    <div key={r.id} className="flex flex-col items-center gap-1">
                      <span style={{ color: 'var(--accent-primary)' }}>{r.durationHours}h</span>
                      <div className="flex h-20 w-full items-end rounded p-0.5" style={{ background: 'var(--bg-input)' }}>
                        <div
                          className="w-full rounded-xs"
                          style={{
                            height: `${Math.min(100, Math.max(15, (r.durationHours / 10) * 100))}%`,
                            background: 'var(--accent-arcane)',
                          }}
                        />
                      </div>
                      <span style={{ color: 'var(--text-muted)' }}>{r.date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* MEASUREMENTS TAB */}
      {activeTab === 'measurements' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card variant="midnight" padding="lg" className="lg:col-span-5 space-y-3">
            <h3 className="font-heading text-xl font-semibold">Record Measurement</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Records are append-only so your historical entries are never overwritten. Weight never determines XP.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const val = Number(measVal);
                if (!Number.isFinite(val) || val <= 0) return;
                const unit = measLabel === 'Weight' ? weightUnit : lengthUnit;
                await sanctuaryRepository.addMeasurement({
                  metricKey: measLabel.toLowerCase(),
                  metricLabel: measLabel,
                  value: val,
                  unit,
                  recordedAt: measDate,
                  notes: measNotes,
                });
                setMeasVal('');
                setMeasNotes('');
                await loadAll();
                showToast('Measurement saved to history.', 'success');
              }}
              className="space-y-3"
            >
              <Select aria-label="Metric type" value={measLabel} onChange={(e) => setMeasLabel(e.target.value)}>
                {['Weight', 'Height', 'Waist', 'Hips', 'Chest', 'Arms', 'Thighs'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  step="0.1"
                  placeholder={`Value (${measLabel === 'Weight' ? weightUnit : lengthUnit})`}
                  value={measVal}
                  onChange={(e) => setMeasVal(e.target.value)}
                  required
                />
                <Input type="date" value={measDate} onChange={(e) => setMeasDate(e.target.value)} required />
              </div>
              <Input placeholder="Optional note" value={measNotes} onChange={(e) => setMeasNotes(e.target.value)} />
              <Button type="submit" variant="primary" className="w-full">Save Record</Button>
            </form>
          </Card>

          <Card variant="midnight" padding="lg" className="lg:col-span-7 space-y-4">
            <h3 className="font-heading text-xl font-semibold">{measLabel} History ({measurementSeries.length})</h3>
            {measurementSeries.length === 0 ? (
              <p className="py-6 text-sm" style={{ color: 'var(--text-muted)' }}>No {measLabel} records yet.</p>
            ) : (
              <div className="space-y-2">
                {measurements.filter((m) => m.metricLabel === measLabel).map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-xl px-3 py-2 text-xs" style={{ background: 'var(--bg-input)' }}>
                    <span><strong>{m.value} {m.unit}</strong> · {m.recordedAt} {m.notes ? `· ${m.notes}` : ''}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await sanctuaryRepository.deleteMeasurement(m.id);
                        await loadAll();
                      }}
                      className="cursor-pointer rounded p-1 hover:bg-white/10"
                      style={{ color: 'var(--accent-blush)' }}
                      aria-label="Delete measurement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* SKINCARE & CYCLE TAB */}
      {activeTab === 'skincare' && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            {skincare.map((routine) => (
              <Card key={routine.id} variant="midnight" padding="lg" className="space-y-3">
                <h3 className="font-heading text-xl font-semibold">{routine.timeOfDay} Skincare Routine</h3>
                <div className="space-y-2">
                  {routine.products.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={async () => {
                        const updated = {
                          ...routine,
                          products: routine.products.map((p) =>
                            p.id === prod.id ? { ...p, completedToday: !p.completedToday } : p
                          ),
                        };
                        await sanctuaryRepository.saveSkincareRoutine(updated);
                        await loadAll();
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs"
                      style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 ${prod.completedToday ? '' : 'opacity-30'}`}
                          style={prod.completedToday ? { color: 'var(--accent-primary)' } : undefined}
                        />
                        {prod.name}
                      </span>
                      <Badge>{prod.category}</Badge>
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const name = prodDraft[routine.id]?.trim();
                    if (!name) return;
                    await sanctuaryRepository.saveSkincareRoutine({
                      ...routine,
                      products: [
                        ...routine.products,
                        { id: `${Date.now()}`, name, category: 'Step', order: routine.products.length, completedToday: false },
                      ],
                    });
                    setProdDraft((prev) => ({ ...prev, [routine.id]: '' }));
                    await loadAll();
                  }}
                  className="flex gap-2 pt-1"
                >
                  <Input
                    placeholder="Add product..."
                    value={prodDraft[routine.id] ?? ''}
                    onChange={(e) => setProdDraft((prev) => ({ ...prev, [routine.id]: e.target.value }))}
                    className="py-1 text-xs"
                  />
                  <Button type="submit" size="sm" variant="secondary">Add</Button>
                </form>
              </Card>
            ))}
          </div>

          {settings?.privacy.showMenstrualTracker ? (
            <Card variant="midnight" padding="lg" className="space-y-3">
              <Badge tone="blush">Private Personal Log · Non-Medical</Badge>
              <h3 className="font-heading text-xl font-semibold">Cycle History</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await sanctuaryRepository.addMenstrualRecord({
                    startDate: cycStart,
                    endDate: cycEnd || undefined,
                    symptoms: cycSymptoms.split(',').map((s) => s.trim()).filter(Boolean),
                    notes: '',
                  });
                  setCycSymptoms('');
                  await loadAll();
                  showToast('Cycle entry saved privately.', 'success');
                }}
                className="grid gap-2 sm:grid-cols-4"
              >
                <Input type="date" value={cycStart} onChange={(e) => setCycStart(e.target.value)} required />
                <Input type="date" value={cycEnd} onChange={(e) => setCycEnd(e.target.value)} />
                <Input placeholder="Symptoms (comma-separated)" value={cycSymptoms} onChange={(e) => setCycSymptoms(e.target.value)} />
                <Button type="submit" variant="primary">Log Cycle</Button>
              </form>
              <div className="space-y-1.5 text-xs">
                {cycles.map((c) => (
                  <div key={c.id} className="flex justify-between rounded-lg px-3 py-2" style={{ background: 'var(--bg-input)' }}>
                    <span>{c.startDate}{c.endDate ? ` → ${c.endDate}` : ''} · {c.symptoms.join(', ') || 'No symptoms noted'}</span>
                    <button type="button" onClick={async () => { await sanctuaryRepository.deleteMenstrualRecord(c.id); await loadAll(); }} className="cursor-pointer" style={{ color: 'var(--accent-blush)' }} aria-label="Delete cycle record">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card variant="midnight" padding="md">
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                The optional private Cycle Tracker is hidden by default. Enable it anytime in Settings → Privacy & Data.
              </p>
            </Card>
          )}
        </div>
      )}

      <WorkoutPlanBuilderModal
        open={builderOpen}
        onClose={() => {
          setBuilderOpen(false);
          setEditingPlan(null);
        }}
        initialPlan={editingPlan}
        exercises={exercises}
        weightUnit={weightUnit}
        onCreateCustomExercise={async (input) => {
          const ex = await sanctuaryRepository.addCustomExercise({
            name: input.name,
            category: input.category,
            muscleGroup: input.muscleGroup,
            description: 'Custom exercise',
            equipment: input.equipment,
            instructions: '',
            difficulty: 'beginner',
            exerciseType: 'strength',
          });
          await loadAll();
          return ex;
        }}
        onSavePlan={async (plan) => {
          await sanctuaryRepository.saveWorkoutPlan({
            id: plan.id,
            name: plan.name,
            focus: plan.focus,
            description: plan.description,
            exercises: plan.exercises,
            isTemplate: false,
          });
          await loadAll();
          showToast(plan.id ? 'Workout plan updated.' : 'Workout plan saved.', 'success');
        }}
      />

      <Modal
        open={Boolean(schedulePlanTarget)}
        onClose={() => setSchedulePlanTarget(null)}
        title="Schedule Workout in The Almanac"
        subtitle={schedulePlanTarget ? schedulePlanTarget.name : ''}
        maxWidthClass="max-w-md"
      >
        {schedulePlanTarget && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await sanctuaryRepository.scheduleWorkout(schedulePlanTarget, scheduleDate, scheduleTime);
              setSchedulePlanTarget(null);
              await loadAll();
              showToast(`Scheduled "${schedulePlanTarget.name}" on ${scheduleDate}.`, 'success');
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="sched-w-date">Workout Date</FieldLabel>
                <Input id="sched-w-date" type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} required />
              </div>
              <div>
                <FieldLabel htmlFor="sched-w-time">Time</FieldLabel>
                <Input id="sched-w-time" type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSchedulePlanTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary">Add to Almanac</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
