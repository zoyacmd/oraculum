import Dexie, { type Table } from 'dexie';
import type {
  AcademicDeadline,
  AchievementItem,
  ActivityLog,
  AffirmationItem,
  AppNotification,
  BodyMeasurement,
  BudgetItem,
  CalendarEvent,
  CertificateItem,
  Exercise,
  FinanceTransaction,
  HabitItem,
  HydrationLog,
  JournalBook,
  JournalEntry,
  MasteryPath,
  MenstrualRecord,
  ProjectItem,
  QuestItem,
  ReadingBook,
  ReadingSession,
  RewardItem,
  SavingsContribution,
  SavingsGoal,
  SideQuestHistoryItem,
  SkincareRoutine,
  SleepRecord,
  StudySession,
  StudySubject,
  TaskItem,
  ThemeDefinition,
  TreasuryConfig,
  UserProfile,
  UserSettings,
  WorkoutPlan,
  WorkoutSession,
  XpHistoryEntry,
} from '../types/models';

export class OraculumDatabase extends Dexie {
  profiles!: Table<UserProfile, string>;
  settings!: Table<UserSettings, string>;
  themes!: Table<ThemeDefinition, string>;
  notifications!: Table<AppNotification, string>;

  tasks!: Table<TaskItem, string>;
  habits!: Table<HabitItem, string>;
  calendarEvents!: Table<CalendarEvent, string>;

  journalBooks!: Table<JournalBook, string>;
  journalEntries!: Table<JournalEntry, string>;

  exercises!: Table<Exercise, string>;
  workoutPlans!: Table<WorkoutPlan, string>;
  workoutSessions!: Table<WorkoutSession, string>;
  measurements!: Table<BodyMeasurement, string>;
  hydrationLogs!: Table<HydrationLog, string>;
  activityLogs!: Table<ActivityLog, string>;
  sleepRecords!: Table<SleepRecord, string>;
  skincareRoutines!: Table<SkincareRoutine, string>;
  menstrualRecords!: Table<MenstrualRecord, string>;

  studySubjects!: Table<StudySubject, string>;
  studySessions!: Table<StudySession, string>;
  academicDeadlines!: Table<AcademicDeadline, string>;
  projects!: Table<ProjectItem, string>;
  certificates!: Table<CertificateItem, string>;

  readingBooks!: Table<ReadingBook, string>;
  readingSessions!: Table<ReadingSession, string>;

  financeTransactions!: Table<FinanceTransaction, string>;
  budgets!: Table<BudgetItem, string>;
  savingsGoals!: Table<SavingsGoal, string>;
  treasuryConfig!: Table<TreasuryConfig, string>;
  savingsContributions!: Table<SavingsContribution, string>;

  quests!: Table<QuestItem, string>;
  sideQuestHistory!: Table<SideQuestHistoryItem, string>;
  xpHistory!: Table<XpHistoryEntry, string>;
  masteryPaths!: Table<MasteryPath, string>;
  achievements!: Table<AchievementItem, string>;
  rewards!: Table<RewardItem, string>;
  affirmations!: Table<AffirmationItem, string>;

  constructor() {
    super('oraculum_v1');

    this.version(1).stores({
      profiles: 'id',
      settings: 'id',
      themes: 'id, isBuiltIn, name',
      notifications: 'id, read, category, createdAt',

      tasks: 'id, completed, dueDate, priority, category, questId',
      habits: 'id, paused, frequency',
      calendarEvents: 'id, startAt, endAt, category, questId',

      journalBooks: 'id, archived, category, lastEntryAt',
      journalEntries: 'id, bookId, entryDate, mood, isFavorite, isBookmarked',

      exercises: 'id, category, muscleGroup, equipment, exerciseType',
      workoutPlans: 'id, focus, isTemplate',
      workoutSessions: 'id, planId, startedAt',
      measurements: 'id, metricKey, recordedAt',
      hydrationLogs: 'id, date',
      activityLogs: 'id, date',
      sleepRecords: 'id, date',
      skincareRoutines: 'id, timeOfDay',
      menstrualRecords: 'id, startDate',

      studySubjects: 'id, priority',
      studySessions: 'id, subjectId, date',
      academicDeadlines: 'id, subjectId, dueAt, completed, kind',
      projects: 'id, status, priority, deadline',
      certificates: 'id, completedDate',

      readingBooks: 'id, shelf, author, genre',
      readingSessions: 'id, bookId, date',

      financeTransactions: 'id, type, category, date',
      budgets: 'id, category, month',
      savingsGoals: 'id, deadline',

      quests: 'id, questType, completed, priority, dueDate, linkedRealm',
      sideQuestHistory: 'id, templateId, status, actedAt',
      xpHistory: 'id, realm, awardedAt',
      masteryPaths: 'id, group',
      achievements: 'id, key, category, unlocked',
      rewards: 'id, xpCost',
      affirmations: 'id, category, isFavorite, lastShownDate',
    });

    this.version(2).stores({
      treasuryConfig: 'id',
      savingsContributions: 'id, goalId, date, month',
    });
  }
}

export const db = new OraculumDatabase();
