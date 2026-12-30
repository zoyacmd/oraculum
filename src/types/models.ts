export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type RealmId =
  | 'observatory'
  | 'scriptorium'
  | 'almanac'
  | 'sanctuary'
  | 'academy'
  | 'athenaeum'
  | 'treasury'
  | 'guild';

export type AvatarId =
  | 'owl'
  | 'cat'
  | 'moth'
  | 'astrolabe'
  | 'lantern'
  | 'fox'
  | 'raven'
  | 'compass'
  | 'tome'
  | 'stag'
  | 'star';

export interface RadarAttribute {
  id: string;
  name: string;
  value: number;
  maxValue: number;
  color: string;
  visible: boolean;
}

export interface UserProfile extends BaseEntity {
  name: string;
  characterTitle: string;
  avatarId: AvatarId;
  avatarDataUrl?: string;
  bio: string;
  personalGoals: string[];
  level: number;
  currentXp: number;
  totalXp: number;
  spentXp?: number;
  xpToNextLevel: number;
  hasSeenOpening: boolean;
  onboardingCompleted: boolean;
  radarAttributes: RadarAttribute[];
}

export interface ThemeTokens {
  bgCanvas: string;
  bgSurface: string;
  bgSurfaceElevated: string;
  bgInput: string;
  bgTavern: string;
  bgParchment: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnParchment: string;
  textOnAccent: string;
  accentPrimary: string;
  accentArcane: string;
  accentBlush: string;
  borderSubtle: string;
  borderBrass: string;
}

export interface ThemeDefinition extends BaseEntity {
  name: string;
  description: string;
  mode: 'dark' | 'light';
  isBuiltIn: boolean;
  tokens: ThemeTokens;
}

export type WeightUnit = 'kg' | 'lb';
export type LengthUnit = 'cm' | 'in';
export type VolumeUnit = 'ml' | 'oz';
export type FontScaleOption = 'sm' | 'md' | 'lg';
export type WeekdayName =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface UnitPreferences {
  weight: WeightUnit;
  length: LengthUnit;
  volume: VolumeUnit;
  currency: string;
}

export interface SchedulePreferences {
  universityStart: string;
  universityEnd: string;
  workStart: string;
  workEnd: string;
  curfewTime: string;
  curfewEnabled: boolean;
  restDays: WeekdayName[];
  availableEquipment: string[];
  dailySideQuestLimit: number;
}

export interface NotificationPreferences {
  enabled: boolean;
  dailyAffirmation: boolean;
  affirmationTime: string;
  eveningReflection: boolean;
  eveningReflectionTime: string;
  quests: boolean;
  study: boolean;
  hydration: boolean;
  skincare: boolean;
  almanac: boolean;
  reading?: boolean;
  habits?: boolean;
  finance?: boolean;
  workouts?: boolean;
  steps?: boolean;
  hydrationIntervalMinutes?: number;
  wakingHoursStart?: string;
  wakingHoursEnd?: string;
  soundEnabled?: boolean;
  soundVolume?: number;
  snoozeMinutes?: number;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  frequency?: 'minimal' | 'balanced' | 'frequent';
  catCompanionEnabled?: boolean;
  customCatReminders?: string[];
  browserNotificationsEnabled?: boolean;
}

export interface PrivacyPreferences {
  journalLockEnabled: boolean;
  journalPinHash: string;
  hideSensitiveOnDashboard: boolean;
  showMenstrualTracker: boolean;
}

export interface DashboardWidgetConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
}

export interface DailyIntentionItem {
  id: string;
  text: string;
  done: boolean;
}

export interface AuthorCollection {
  id: string;
  author: string;
  note: string;
  titles: string[];
}

export type CompanionDefaultPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type CompanionIdleMode = 'sitting' | 'curled' | 'realm';
export type CompanionDoubleClickAction = 'open-oraculum' | 'toggle-star' | 'none';
export type CompanionIdleFrequency = 'calm' | 'balanced' | 'lively';
export type CompanionMovementIntensity = 'gentle' | 'normal' | 'energetic';
export type CompanionAnimationIntensity = 'subtle' | 'normal' | 'lively';
export type CompanionSleepBehaviour = 'auto' | 'stay-awake' | 'extra-sleepy';

export interface CompanionSoundSettings {
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  purrVolume: number; // 0..1
  notificationVolume: number; // 0..1
  celebrationVolume?: number; // 0..1
  muted: boolean;
  muteWhileWorking: boolean;
}

export interface CompanionDesktopSettings {
  rememberPosition: boolean;
  rememberSize: boolean;
  startWithWindows: boolean;
  startMinimised: boolean;
  preferredMonitorId?: number;
}

export interface CompanionPreferences {
  visible: boolean;
  sizeScale: number; // 0.75..1.4 (1.0 ≈ 4 cm physical height)
  defaultPosition?: CompanionDefaultPosition;
  defaultIdleMode: CompanionIdleMode;
  cursorTracking: boolean;
  followCursorMovement?: boolean;
  pettingEnabled: boolean;
  boopEnabled?: boolean;
  playEnabled: boolean;
  starChasingEnabled: boolean;
  idleAnimationsEnabled: boolean;
  realmActivitiesEnabled: boolean;
  alwaysOnTop: boolean;
  allowWandering: boolean;
  idleFrequency?: CompanionIdleFrequency;
  movementIntensity?: CompanionMovementIntensity;
  animationIntensity?: CompanionAnimationIntensity;
  sleepBehaviour?: CompanionSleepBehaviour;
  doubleClickAction: CompanionDoubleClickAction;
  sound: CompanionSoundSettings;
  desktop: CompanionDesktopSettings;
}

export interface UserSettings extends BaseEntity {
  activeThemeId: string;
  reducedMotion: boolean;
  fontScale: FontScaleOption;
  sidebarCollapsed: boolean;
  units: UnitPreferences;
  schedule: SchedulePreferences;
  notifications: NotificationPreferences;
  privacy: PrivacyPreferences;
  dashboardLayout: DashboardWidgetConfig[];
  hydrationGoalMl?: number;
  stepsGoalDaily?: number;
  annualReadingGoal?: number;
  customReadingShelves?: string[];
  dailyIntentionsByDate?: Record<string, DailyIntentionItem[]>;
  authorCollections?: AuthorCollection[];
  journalMonthsByBook?: Record<string, string[]>;
  companion?: CompanionPreferences;
  timezone?: string;
  lastBackupAt?: string;
  autoBackupEnabled?: boolean;
  lastVisitedRoute: string;
}

export interface AppNotification extends BaseEntity {
  title: string;
  message: string;
  category:
    | 'system'
    | 'quest'
    | 'affirmation'
    | 'almanac'
    | 'sanctuary'
    | 'academy'
    | 'athenaeum'
    | 'treasury'
    | 'habit'
    | 'cat';
  read: boolean;
  snoozedUntil?: string;
  actionRoute?: string;
}

/* --- Future & Full-Domain Entities (Milestone 2–8) --- */

export interface TaskItem extends BaseEntity {
  title: string;
  description: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  completed: boolean;
  completedAt?: string;
  notes: string;
  questId?: string;
}

export interface HabitItem extends BaseEntity {
  title: string;
  frequency: 'daily' | 'weekly' | 'custom';
  customDays: WeekdayName[];
  reminderTime?: string;
  paused: boolean;
  completedDates: string[];
  notes: string;
}

export interface CalendarEvent extends BaseEntity {
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  category:
    | 'event'
    | 'task'
    | 'exam'
    | 'deadline'
    | 'milestone'
    | 'birthday'
    | 'personal'
    | 'workout';
  color: string;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  reminderMinutes?: number;
  questId?: string;
  workoutPlanId?: string;
  workoutSessionId?: string;
  completed?: boolean;
}

export interface JournalBook extends BaseEntity {
  title: string;
  subtitle: string;
  category: string;
  coverColor: string;
  coverImage?: string;
  spineStyle: 'classic' | 'gilded' | 'botanical' | 'celestial';
  description: string;
  lastEntryAt?: string;
  archived: boolean;
  isPrivate: boolean;
}

export interface JournalEntry extends BaseEntity {
  bookId: string;
  entryDate: string;
  entryTime?: string;
  title: string;
  contentHtml: string;
  mood: string;
  tags: string[];
  isFavorite: boolean;
  isBookmarked: boolean;
  attachments: string[];
}

export interface Exercise extends BaseEntity {
  name: string;
  category: string;
  muscleGroup: string;
  description: string;
  equipment: string;
  instructions: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  exerciseType: 'strength' | 'cardio' | 'mobility' | 'core';
  isCustom: boolean;
}

export interface WorkoutExerciseTarget {
  exerciseId: string;
  exerciseName: string;
  muscleGroup?: string;
  equipment?: string;
  sets: Array<{
    reps?: number;
    weight?: number;
    durationSec?: number;
    distance?: number;
    restSec: number;
  }>;
  notes: string;
}

export interface WorkoutPlan extends BaseEntity {
  name: string;
  focus: string;
  description: string;
  exercises: WorkoutExerciseTarget[];
  isTemplate: boolean;
}

export interface WorkoutSession extends BaseEntity {
  planId?: string;
  planName: string;
  startedAt: string;
  finishedAt?: string;
  durationMin: number;
  completedSets: Array<{
    exerciseId: string;
    exerciseName: string;
    setIndex: number;
    reps?: number;
    weight?: number;
    durationSec?: number;
    completed: boolean;
  }>;
  notes: string;
}

export interface BodyMeasurement extends BaseEntity {
  metricKey: string;
  metricLabel: string;
  value: number;
  unit: string;
  recordedAt: string;
  notes: string;
  hidden?: boolean;
}

export interface HydrationLog extends BaseEntity {
  date: string;
  amountMl: number;
  note?: string;
}

export interface ActivityLog extends BaseEntity {
  date: string;
  steps: number;
  distanceKm: number;
  durationMin: number;
  notes: string;
}

export interface SleepRecord extends BaseEntity {
  date: string;
  sleepStart: string;
  wakeUp: string;
  durationHours: number;
  quality: 1 | 2 | 3 | 4 | 5;
  notes: string;
}

export interface SkincareRoutine extends BaseEntity {
  timeOfDay: 'AM' | 'PM';
  products: Array<{
    id: string;
    name: string;
    category: string;
    order: number;
    completedToday: boolean;
  }>;
  reactionNotes: string;
  lastCompletedDate?: string;
}

export interface MenstrualRecord extends BaseEntity {
  startDate: string;
  endDate?: string;
  symptoms: string[];
  notes: string;
}

export interface StudySubject extends BaseEntity {
  name: string;
  code: string;
  priority: 'low' | 'medium' | 'high';
  topics: string[];
  notes: string;
  color: string;
}

export interface StudySession extends BaseEntity {
  subjectId?: string;
  subjectName: string;
  durationMin: number;
  sessionType: 'pomodoro' | 'stopwatch' | 'custom';
  topicsCovered: string;
  notes: string;
  date: string;
}

export interface AcademicDeadline extends BaseEntity {
  subjectId?: string;
  title: string;
  kind: 'exam' | 'assignment' | 'submission' | 'research';
  dueAt: string;
  completed: boolean;
  notes: string;
}

export interface ProjectItem extends BaseEntity {
  title: string;
  description: string;
  status: 'planned' | 'active' | 'paused' | 'completed';
  priority: 'low' | 'medium' | 'high';
  deadline?: string;
  milestones: Array<{ id: string; title: string; done: boolean }>;
  deliverables: string[];
  resources: string[];
  notes: string;
}

export interface CertificateItem extends BaseEntity {
  title: string;
  provider: string;
  completedDate: string;
  skills: string[];
  resourceUrl: string;
  notes: string;
}

export type BookSpinePalette =
  | 'navy'
  | 'violet'
  | 'burgundy'
  | 'indigo'
  | 'slate'
  | 'plum'
  | 'forest';
export type BookCoverMotif =
  | 'moon'
  | 'stars'
  | 'botanical'
  | 'compass'
  | 'crown'
  | 'key'
  | 'quill'
  | 'lantern';

export interface ReadingBook extends BaseEntity {
  title: string;
  author: string;
  shelf: 'want' | 'reading' | 'finished' | 'paused' | 'abandoned';
  genre: string;
  coverColor: string;
  totalPages: number;
  currentPage: number;
  startDate?: string;
  finishDate?: string;
  rating?: number;
  review: string;
  notes: string;
  quotes: string[];
  seriesName?: string;
  seriesOrder?: number;
  isPrimaryCurrentRead?: boolean;
  customShelves?: string[];
  spinePalette?: BookSpinePalette;
  coverMotif?: BookCoverMotif;
}

export interface ReadingSession extends BaseEntity {
  bookId: string;
  date: string;
  pagesRead: number;
  notes: string;
}

export interface FinanceTransaction extends BaseEntity {
  type: 'income' | 'expense';
  amount: number;
  currency: string;
  category: string;
  title: string;
  description?: string;
  date: string;
  paymentMethod?: string;
  recurring: boolean;
  notes: string;
}

export interface BudgetItem extends BaseEntity {
  category: string;
  month: string;
  limitAmount: number;
  currency: string;
}

export interface SavingsGoal extends BaseEntity {
  title: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
  deadline?: string;
  notes: string;
}

export interface TreasuryConfig extends BaseEntity {
  dailyBudget: number;
  monthlyBudget: number;
  monthlySavingsTarget: number;
  incomeTrackingEnabled: boolean;
  rolloverEnabled?: boolean;
  customExpenseCategories: string[];
  customIncomeCategories: string[];
}

export interface SavingsContribution extends BaseEntity {
  goalId: string;
  goalTitle: string;
  amount: number;
  date: string;
  month: string;
  notes: string;
}

export interface QuestItem extends BaseEntity {
  title: string;
  description: string;
  questType: 'daily' | 'weekly' | 'monthly' | 'academic' | 'fitness' | 'personal' | 'long-term' | 'side';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  timeEstimateMin: number;
  difficulty: 'gentle' | 'moderate' | 'challenging';
  xpReward: number;
  completed: boolean;
  completedAt?: string;
  notes: string;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  subtasks: Array<{ id: string; title: string; done: boolean }>;
  linkedRealm?: RealmId;
  masteryPathId?: string;
}

export interface SideQuestHistoryItem extends BaseEntity {
  templateId: string;
  title: string;
  category: string;
  status: 'accepted' | 'completed' | 'skipped' | 'saved';
  actedAt: string;
}

export interface XpHistoryEntry extends BaseEntity {
  amount: number;
  source: string;
  realm: RealmId;
  note: string;
  awardedAt: string;
  dedupeKey?: string;
}

export interface MasteryPath extends BaseEntity {
  name: string;
  group: 'physical' | 'intellectual' | 'creative' | 'personal' | 'custom';
  description: string;
  skills: Array<{
    id: string;
    name: string;
    xp: number;
    targetXp: number;
    notes: string;
  }>;
}

export interface AchievementItem extends BaseEntity {
  key: string;
  title: string;
  description: string;
  category: 'academic' | 'physical' | 'creative' | 'personal' | 'reading' | 'financial' | 'exploration' | 'consistency';
  xpBonus: number;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface RewardItem extends BaseEntity {
  title: string;
  description: string;
  xpCost: number;
  redeemedCount: number;
  lastRedeemedAt?: string;
}

export interface AffirmationItem extends BaseEntity {
  text: string;
  category: string;
  isFavorite: boolean;
  isCustom: boolean;
  lastShownDate?: string;
  reflectionNote?: string;
}
