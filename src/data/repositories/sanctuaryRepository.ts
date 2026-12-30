import { db } from '../db';
import { createId, nowIso } from '../seed';
import { guildRepository } from './guildRepository';
import { broadcastCelebration } from '../companionBridge';
import type {
  ActivityLog,
  BodyMeasurement,
  CalendarEvent,
  Exercise,
  MenstrualRecord,
  SkincareRoutine,
  SleepRecord,
  WorkoutPlan,
  WorkoutSession,
} from '../../types/models';

const BUILT_IN_EXERCISES: Array<Omit<Exercise, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    name: 'Bodyweight Squat',
    category: 'Lower Body',
    muscleGroup: 'Quadriceps & Glutes',
    description: 'Foundational lower-body squat pattern.',
    equipment: 'Bodyweight only',
    instructions: 'Stand shoulder-width apart, sit hips back and down, keep chest lifted, press through heels.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Push-Up',
    category: 'Upper Body',
    muscleGroup: 'Chest, Shoulders & Triceps',
    description: 'Classic upper-body push exercise (knees or full).',
    equipment: 'Bodyweight only',
    instructions: 'Hands under shoulders, brace core, lower chest smoothly toward floor and press back up.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Reverse Lunge',
    category: 'Lower Body',
    muscleGroup: 'Glutes & Hamstrings',
    description: 'Joint-friendly unilateral leg strength movement.',
    equipment: 'Bodyweight only',
    instructions: 'Step one foot back, lower back knee gently toward the floor, drive through front heel.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Plank Hold',
    category: 'Core',
    muscleGroup: 'Deep Core & Shoulders',
    description: 'Isometric trunk stability hold.',
    equipment: 'Yoga mat',
    instructions: 'Forearms or hands under shoulders, straight line from head to heels, breathe steadily.',
    difficulty: 'beginner',
    exerciseType: 'core',
    isCustom: false,
  },
  {
    name: 'Glute Bridge',
    category: 'Lower Body',
    muscleGroup: 'Glutes & Lower Back',
    description: 'Hip extension movement ideal after long sitting.',
    equipment: 'Yoga mat',
    instructions: 'Lie on back with knees bent, squeeze glutes to lift hips until torso aligns with thighs.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Cat-Cow Spine Flow',
    category: 'Mobility',
    muscleGroup: 'Spine & Shoulders',
    description: 'Gentle rhythmic flexion and extension for desk posture.',
    equipment: 'Yoga mat',
    instructions: 'Alternate arching and rounding the spine slowly with each inhale and exhale.',
    difficulty: 'beginner',
    exerciseType: 'mobility',
    isCustom: false,
  },
  {
    name: 'Dumbbell Goblet Squat',
    category: 'Lower Body',
    muscleGroup: 'Quadriceps & Glutes',
    description: 'Loaded squat holding a dumbbell at chest height.',
    equipment: 'Dumbbells',
    instructions: 'Hold one dumbbell vertically against your chest and squat smoothly with control.',
    difficulty: 'intermediate',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Bent-Over Row',
    category: 'Upper Body',
    muscleGroup: 'Back & Biceps',
    description: 'Pulling pattern to balance desk and push work.',
    equipment: 'Dumbbells',
    instructions: 'Hinge at the hips with flat back, pull dumbbells toward your ribs, pause and lower.',
    difficulty: 'intermediate',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Brisk Campus Walk',
    category: 'Cardio',
    muscleGroup: 'Cardiovascular & Legs',
    description: 'Low-impact steady aerobic movement.',
    equipment: 'Bodyweight only',
    instructions: 'Walk at a comfortable brisk pace outdoors or indoors.',
    difficulty: 'beginner',
    exerciseType: 'cardio',
    isCustom: false,
  },
  {
    name: 'Dead Bug',
    category: 'Core',
    muscleGroup: 'Deep Core',
    description: 'Controlled alternating arm-and-leg core exercise.',
    equipment: 'Yoga mat',
    instructions: 'Keep lower back gently pressed to the mat while extending opposite arm and leg.',
    difficulty: 'beginner',
    exerciseType: 'core',
    isCustom: false,
  },
  {
    name: 'Incline Push-Up',
    category: 'Upper Body',
    muscleGroup: 'Chest & Triceps',
    description: 'Accessible elevated push-up progression using a sturdy desk or wall.',
    equipment: 'Bodyweight only',
    instructions: 'Place hands on a stable elevated surface, keep body straight, lower chest and press.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Overhead Press',
    category: 'Upper Body',
    muscleGroup: 'Shoulders & Triceps',
    description: 'Vertical pressing strength movement for shoulders.',
    equipment: 'Dumbbells',
    instructions: 'Brace core, press dumbbells overhead without arching lower back, lower slowly.',
    difficulty: 'intermediate',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Floor Press',
    category: 'Upper Body',
    muscleGroup: 'Chest & Triceps',
    description: 'Shoulder-friendly chest press performed from the floor or mat.',
    equipment: 'Dumbbells',
    instructions: 'Lie with knees bent, lower elbows gently to floor at 45°, press back up.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Lateral Raise',
    category: 'Upper Body',
    muscleGroup: 'Shoulders',
    description: 'Isolated lateral deltoid raise for posture and shoulder stability.',
    equipment: 'Dumbbells',
    instructions: 'Raise light dumbbells out to the sides to shoulder height with soft elbows.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Single-Arm Dumbbell Row',
    category: 'Upper Body',
    muscleGroup: 'Back & Biceps',
    description: 'Unilateral pulling strength with torso support.',
    equipment: 'Dumbbells',
    instructions: 'Support one hand on a chair or knee, row dumbbell toward hip keeping shoulders square.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Bicep Curl',
    category: 'Upper Body',
    muscleGroup: 'Biceps',
    description: 'Controlled elbow flexion with dumbbells.',
    equipment: 'Dumbbells',
    instructions: 'Keep elbows pinned beside torso, curl smoothly and lower over 2 seconds.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Chair Tricep Dip',
    category: 'Upper Body',
    muscleGroup: 'Triceps & Shoulders',
    description: 'Bodyweight tricep exercise using a stable chair edge.',
    equipment: 'Bodyweight only',
    instructions: 'Hands gripping front edge of chair, bend elbows straight back and press upward.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Resistance Band Pull-Apart',
    category: 'Upper Body',
    muscleGroup: 'Upper Back & Rear Shoulders',
    description: 'Posture-restoring horizontal pull using a band.',
    equipment: 'Resistance bands',
    instructions: 'Hold band at shoulder width, draw arms wide squeezing shoulder blades gently.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Romanian Deadlift',
    category: 'Lower Body',
    muscleGroup: 'Hamstrings & Glutes',
    description: 'Hip-hinge movement strengthening the posterior chain.',
    equipment: 'Dumbbells',
    instructions: 'Soft knees, hinge hips back sliding weights close to shins, stand tall via glutes.',
    difficulty: 'intermediate',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Dumbbell Squat',
    category: 'Lower Body',
    muscleGroup: 'Quadriceps & Glutes',
    description: 'Weighted squat holding dumbbells at sides or shoulders.',
    equipment: 'Dumbbells',
    instructions: 'Sit hips back and down keeping knees tracked over toes, drive evenly to stand.',
    difficulty: 'intermediate',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Bulgarian Split Squat',
    category: 'Lower Body',
    muscleGroup: 'Quadriceps & Glutes',
    description: 'Rear-foot elevated single-leg squat for balance and strength.',
    equipment: 'Dumbbells',
    instructions: 'Rest back laces on a low chair, lower vertically through front leg and press up.',
    difficulty: 'advanced',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Standing Calf Raise',
    category: 'Lower Body',
    muscleGroup: 'Calves & Ankles',
    description: 'Ankle stability and lower-leg strength.',
    equipment: 'Bodyweight only',
    instructions: 'Rise smoothly onto the balls of your feet, pause at the top, lower slowly.',
    difficulty: 'beginner',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Side Plank',
    category: 'Core',
    muscleGroup: 'Obliques & Hips',
    description: 'Lateral core endurance hold (knees or full).',
    equipment: 'Yoga mat',
    instructions: 'Stack elbow beneath shoulder, lift hips into a straight diagonal line and breathe.',
    difficulty: 'beginner',
    exerciseType: 'core',
    isCustom: false,
  },
  {
    name: 'Bird-Dog',
    category: 'Core',
    muscleGroup: 'Deep Core & Lower Back',
    description: 'Slow cross-body balance and spine stability drill.',
    equipment: 'Yoga mat',
    instructions: 'From all fours, extend opposite arm and leg smoothly while keeping hips level.',
    difficulty: 'beginner',
    exerciseType: 'core',
    isCustom: false,
  },
  {
    name: "World's Greatest Stretch",
    category: 'Mobility',
    muscleGroup: 'Hips, Spine & Shoulders',
    description: 'Full-body dynamic mobility opener.',
    equipment: 'Yoga mat',
    instructions: 'Step into a deep runner lunge, rotate torso skyward, gently straighten front leg.',
    difficulty: 'beginner',
    exerciseType: 'mobility',
    isCustom: false,
  },
  {
    name: 'Low-Impact March / Jumping Jacks',
    category: 'Cardio',
    muscleGroup: 'Full Body & Cardio',
    description: 'Warm-up or conditioning movement adaptable to dorm/home space.',
    equipment: 'Bodyweight only',
    instructions: 'Perform rhythmic jumping jacks or quiet step-jacks for steady elevation.',
    difficulty: 'beginner',
    exerciseType: 'cardio',
    isCustom: false,
  },
  {
    name: 'Gentle Neck & Shoulder Stretch',
    category: 'Stretching',
    muscleGroup: 'Neck, Traps & Chest',
    description: 'Seated or standing stretch releasing study posture tension.',
    equipment: 'Bodyweight only',
    instructions: 'Tilt ear slowly toward shoulder, hold 20 seconds per side, roll shoulders back.',
    difficulty: 'beginner',
    exerciseType: 'mobility',
    isCustom: false,
  },
  {
    name: 'Seated Hamstring & Calf Stretch',
    category: 'Stretching',
    muscleGroup: 'Hamstrings & Calves',
    description: 'Quiet floor or mat stretch to unwind leg tightness.',
    equipment: 'Yoga mat',
    instructions: 'Extend one leg softly and hinge forward from hips with a neutral spine.',
    difficulty: 'beginner',
    exerciseType: 'mobility',
    isCustom: false,
  },
  {
    name: 'Dumbbell Thruster (Squat to Press)',
    category: 'Full Body',
    muscleGroup: 'Quads, Glutes & Shoulders',
    description: 'Integrated full-body strength and conditioning combo.',
    equipment: 'Dumbbells',
    instructions: 'Squat holding dumbbells at shoulders, drive upward smoothly into overhead press.',
    difficulty: 'intermediate',
    exerciseType: 'strength',
    isCustom: false,
  },
  {
    name: 'Walkout to Inchworm',
    category: 'Full Body',
    muscleGroup: 'Hamstrings, Core & Shoulders',
    description: 'Fluid bodyweight full-body warm-up and trunk stabilizer.',
    equipment: 'Yoga mat',
    instructions: 'Hinge to mat, walk hands out into high plank, pause, walk hands back to stand.',
    difficulty: 'beginner',
    exerciseType: 'mobility',
    isCustom: false,
  },
];

let sanctuarySeedPromise: Promise<void> | null = null;

export const sanctuaryRepository = {
  async seedDefaults(): Promise<void> {
    if (sanctuarySeedPromise) return sanctuarySeedPromise;
    sanctuarySeedPromise = (async () => {
    const existingEx = await db.exercises.toArray();
    const existingIds = new Set(existingEx.map((e) => e.id));
    const ts = nowIso();

    const missingBuiltIns: Exercise[] = [];
    BUILT_IN_EXERCISES.forEach((e, idx) => {
      const id = `ex_builtin_${idx + 1}`;
      if (!existingIds.has(id)) {
        missingBuiltIns.push({
          ...e,
          id,
          createdAt: ts,
          updatedAt: ts,
        });
      }
    });
    if (missingBuiltIns.length > 0) {
      await db.exercises.bulkPut(missingBuiltIns);
    }

    const planCount = await db.workoutPlans.count();
    if (planCount === 0) {
      const allEx = await db.exercises.toArray();
      const squat = allEx.find((e) => e.name === 'Bodyweight Squat') ?? allEx[0];
      const pushup = allEx.find((e) => e.name === 'Push-Up') ?? allEx[1];
      const bridge = allEx.find((e) => e.name === 'Glute Bridge') ?? allEx[2];
      const plank = allEx.find((e) => e.name === 'Plank Hold') ?? allEx[3];
      const catCow = allEx.find((e) => e.name === 'Cat-Cow Spine Flow') ?? allEx[4];

      if (squat && pushup && bridge && plank && catCow) {
        await db.workoutPlans.bulkPut([
          {
            id: 'wplan_starter_1',
            name: 'Full Body Foundations',
            focus: 'Full Body',
            description: 'Balanced bodyweight strength routine you can do anywhere.',
            isTemplate: true,
            exercises: [
              {
                exerciseId: squat.id,
                exerciseName: squat.name,
                muscleGroup: squat.muscleGroup,
                equipment: squat.equipment,
                sets: [
                  { reps: 12, weight: 0, restSec: 60 },
                  { reps: 12, weight: 0, restSec: 60 },
                  { reps: 12, weight: 0, restSec: 60 },
                ],
                notes: 'Controlled tempo',
              },
              {
                exerciseId: pushup.id,
                exerciseName: pushup.name,
                muscleGroup: pushup.muscleGroup,
                equipment: pushup.equipment,
                sets: [
                  { reps: 8, weight: 0, restSec: 60 },
                  { reps: 8, weight: 0, restSec: 60 },
                ],
                notes: 'Incline or knees welcome',
              },
              {
                exerciseId: bridge.id,
                exerciseName: bridge.name,
                muscleGroup: bridge.muscleGroup,
                equipment: bridge.equipment,
                sets: [
                  { reps: 15, weight: 0, restSec: 45 },
                  { reps: 15, weight: 0, restSec: 45 },
                ],
                notes: '',
              },
              {
                exerciseId: plank.id,
                exerciseName: plank.name,
                muscleGroup: plank.muscleGroup,
                equipment: plank.equipment,
                sets: [{ durationSec: 30, reps: 1, weight: 0, restSec: 45 }],
                notes: '',
              },
            ],
            createdAt: ts,
            updatedAt: ts,
          },
          {
            id: 'wplan_starter_2',
            name: 'Gentle Desk Unwind',
            focus: 'Mobility',
            description: 'Ten-minute restorative mobility and core flow after study hours.',
            isTemplate: true,
            exercises: [
              {
                exerciseId: catCow.id,
                exerciseName: catCow.name,
                muscleGroup: catCow.muscleGroup,
                equipment: catCow.equipment,
                sets: [{ reps: 10, weight: 0, restSec: 30 }],
                notes: 'Slow breathing',
              },
              {
                exerciseId: bridge.id,
                exerciseName: bridge.name,
                muscleGroup: bridge.muscleGroup,
                equipment: bridge.equipment,
                sets: [{ reps: 12, weight: 0, restSec: 45 }],
                notes: '',
              },
            ],
            createdAt: ts,
            updatedAt: ts,
          },
        ]);
      }
    }

    const skinCount = await db.skincareRoutines.count();
    if (skinCount === 0) {
      await db.skincareRoutines.bulkPut([
        {
          id: 'skincare_am',
          timeOfDay: 'AM',
          products: [
            { id: createId('prod'), name: 'Gentle Cleanser', category: 'Cleanser', order: 0, completedToday: false },
            { id: createId('prod'), name: 'Hydrating Moisturiser', category: 'Moisturiser', order: 1, completedToday: false },
            { id: createId('prod'), name: 'Broad-Spectrum Sunscreen', category: 'SPF', order: 2, completedToday: false },
          ],
          reactionNotes: '',
          createdAt: ts,
          updatedAt: ts,
        },
        {
          id: 'skincare_pm',
          timeOfDay: 'PM',
          products: [
            { id: createId('prod'), name: 'Gentle Cleanser', category: 'Cleanser', order: 0, completedToday: false },
            { id: createId('prod'), name: 'Barrier Repair Cream', category: 'Moisturiser', order: 1, completedToday: false },
          ],
          reactionNotes: '',
          createdAt: ts,
          updatedAt: ts,
        },
      ]);
    }
    })();
    try {
      await sanctuarySeedPromise;
    } finally {
      sanctuarySeedPromise = null;
    }
  },

  async listExercises(): Promise<Exercise[]> {
    await this.seedDefaults();
    const rows = await db.exercises.toArray();
    const seen = new Set<string>();
    const deduped = rows.filter((ex) => {
      if (ex.isCustom) return true;
      const k = ex.name.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return deduped.sort((a, b) => a.name.localeCompare(b.name));
  },

  async addCustomExercise(input: Omit<Exercise, 'id' | 'createdAt' | 'updatedAt' | 'isCustom'>): Promise<Exercise> {
    const ts = nowIso();
    const record: Exercise = {
      ...input,
      id: createId('ex'),
      isCustom: true,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.exercises.put(record);
    return record;
  },

  async listWorkoutPlans(): Promise<WorkoutPlan[]> {
    await this.seedDefaults();
    return db.workoutPlans.toArray();
  },

  async saveWorkoutPlan(plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<WorkoutPlan> {
    const ts = nowIso();
    const existing = plan.id ? await db.workoutPlans.get(plan.id) : undefined;
    const record: WorkoutPlan = {
      ...plan,
      id: existing?.id ?? createId('wplan'),
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    };
    await db.workoutPlans.put(record);
    return record;
  },

  async deleteWorkoutPlan(id: string): Promise<void> {
    await db.workoutPlans.delete(id);
  },

  async listWorkoutSessions(): Promise<WorkoutSession[]> {
    const rows = await db.workoutSessions.toArray();
    return rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },

  async saveWorkoutSession(session: Omit<WorkoutSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<{
    session: WorkoutSession;
    xpAwarded: boolean;
  }> {
    const ts = nowIso();
    const record: WorkoutSession = {
      ...session,
      id: createId('wsess'),
      createdAt: ts,
      updatedAt: ts,
    };
    await db.workoutSessions.put(record);

    // Sync with The Almanac: mark matching planned workout completed or record today's workout on calendar
    const dateKey = record.startedAt.slice(0, 10);
    const calEvents = await db.calendarEvents.toArray();
    const plannedMatch = calEvents.find(
      (ev) =>
        ev.category === 'workout' &&
        !ev.completed &&
        ev.startAt.slice(0, 10) === dateKey &&
        (!record.planId || ev.workoutPlanId === record.planId)
    );
    if (plannedMatch) {
      await db.calendarEvents.update(plannedMatch.id, {
        completed: true,
        workoutSessionId: record.id,
        title: `Completed: ${record.planName}`,
        updatedAt: ts,
      });
    } else {
      const startTime = record.startedAt.slice(11, 16) || '18:00';
      const completedEvt: CalendarEvent = {
        id: createId('evt'),
        title: `Completed: ${record.planName}`,
        description: `${record.durationMin} min · ${record.completedSets.filter((s) => s.completed).length} sets completed`,
        startAt: `${dateKey}T${startTime}`,
        endAt: `${dateKey}T${startTime}`,
        allDay: false,
        category: 'workout',
        color: '#D4A5B5',
        recurrence: 'none',
        workoutPlanId: record.planId,
        workoutSessionId: record.id,
        completed: true,
        createdAt: ts,
        updatedAt: ts,
      };
      await db.calendarEvents.put(completedEvt);
    }

    const res = await guildRepository.awardXp({
      amount: 40,
      source: `Workout: ${record.planName}`,
      realm: 'sanctuary',
      note: `${record.durationMin} min movement`,
      dedupeKey: `workout:${record.id}`,
    });
    await guildRepository.unlockAchievement('first-workout');
    broadcastCelebration('workout-completed', record.planName);
    return { session: record, xpAwarded: res.awarded };
  },

  async listScheduledWorkouts(): Promise<CalendarEvent[]> {
    const rows = await db.calendarEvents.where('category').equals('workout').toArray();
    return rows.sort((a, b) => a.startAt.localeCompare(b.startAt));
  },

  async scheduleWorkout(
    plan: WorkoutPlan,
    dateKey: string,
    startTime = '17:30'
  ): Promise<CalendarEvent> {
    const ts = nowIso();
    const record: CalendarEvent = {
      id: createId('evt'),
      title: `Workout: ${plan.name}`,
      description: `${plan.focus} · ${plan.exercises.length} exercises`,
      startAt: `${dateKey}T${startTime}`,
      endAt: `${dateKey}T${startTime}`,
      allDay: false,
      category: 'workout',
      color: '#D4A5B5',
      recurrence: 'none',
      workoutPlanId: plan.id,
      completed: false,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.calendarEvents.put(record);
    return record;
  },

  async listMeasurements(): Promise<BodyMeasurement[]> {
    const rows = await db.measurements.toArray();
    return rows.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  },

  /**
   * Append-only measurement logging: never overwrites historical measurements and never awards XP for weight loss.
   */
  async addMeasurement(input: {
    metricKey: string;
    metricLabel: string;
    value: number;
    unit: string;
    recordedAt: string;
    notes?: string;
  }): Promise<BodyMeasurement> {
    const ts = nowIso();
    const record: BodyMeasurement = {
      id: createId('meas'),
      metricKey: input.metricKey,
      metricLabel: input.metricLabel.trim(),
      value: input.value,
      unit: input.unit,
      recordedAt: input.recordedAt,
      notes: input.notes?.trim() || '',
      createdAt: ts,
      updatedAt: ts,
    };
    await db.measurements.put(record);
    return record;
  },

  async updateMeasurement(id: string, patch: Partial<BodyMeasurement>): Promise<void> {
    await db.measurements.update(id, { ...patch, updatedAt: nowIso() });
  },

  async deleteMeasurement(id: string): Promise<void> {
    await db.measurements.delete(id);
  },

  async listActivityLogs(): Promise<ActivityLog[]> {
    const rows = await db.activityLogs.toArray();
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  },

  async addActivityLog(input: Omit<ActivityLog, 'id' | 'createdAt' | 'updatedAt'>): Promise<ActivityLog> {
    const ts = nowIso();
    const record: ActivityLog = { ...input, id: createId('act'), createdAt: ts, updatedAt: ts };
    await db.activityLogs.put(record);
    return record;
  },

  async deleteActivityLog(id: string): Promise<void> {
    await db.activityLogs.delete(id);
  },

  async listSleepRecords(): Promise<SleepRecord[]> {
    const rows = await db.sleepRecords.toArray();
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  },

  async addSleepRecord(input: Omit<SleepRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<SleepRecord> {
    const ts = nowIso();
    const record: SleepRecord = { ...input, id: createId('sleep'), createdAt: ts, updatedAt: ts };
    await db.sleepRecords.put(record);
    return record;
  },

  async deleteSleepRecord(id: string): Promise<void> {
    await db.sleepRecords.delete(id);
  },

  async listSkincareRoutines(): Promise<SkincareRoutine[]> {
    await this.seedDefaults();
    return db.skincareRoutines.toArray();
  },

  async saveSkincareRoutine(routine: SkincareRoutine): Promise<void> {
    await db.skincareRoutines.put({ ...routine, updatedAt: nowIso() });
  },

  async listMenstrualRecords(): Promise<MenstrualRecord[]> {
    const rows = await db.menstrualRecords.toArray();
    return rows.sort((a, b) => b.startDate.localeCompare(a.startDate));
  },

  async addMenstrualRecord(input: Omit<MenstrualRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<MenstrualRecord> {
    const ts = nowIso();
    const record: MenstrualRecord = { ...input, id: createId('cyc'), createdAt: ts, updatedAt: ts };
    await db.menstrualRecords.put(record);
    return record;
  },

  async deleteMenstrualRecord(id: string): Promise<void> {
    await db.menstrualRecords.delete(id);
  },
};
