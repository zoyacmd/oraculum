import { db } from './db';
import { DEFAULT_AUTHOR_COLLECTIONS } from './authorCollectionsSeed';
import { BUILT_IN_THEMES } from './themes';
import type { AppNotification, CompanionPreferences, UserProfile, UserSettings } from '../types/models';

export function buildDefaultCompanionPreferences(): CompanionPreferences {
  return {
    visible: true,
    sizeScale: 1,
    defaultPosition: 'bottom-right',
    defaultIdleMode: 'sitting',
    cursorTracking: false,
    followCursorMovement: false,
    pettingEnabled: true,
    boopEnabled: true,
    playEnabled: true,
    starChasingEnabled: true,
    idleAnimationsEnabled: true,
    realmActivitiesEnabled: true,
    alwaysOnTop: true,
    allowWandering: false,
    idleFrequency: 'calm',
    movementIntensity: 'normal',
    animationIntensity: 'normal',
    sleepBehaviour: 'auto',
    doubleClickAction: 'open-oraculum',
    sound: {
      masterVolume: 0.4,
      sfxVolume: 0.65,
      purrVolume: 0.6,
      notificationVolume: 0.55,
      celebrationVolume: 0.65,
      muted: false,
      muteWhileWorking: true,
    },
    desktop: {
      rememberPosition: true,
      rememberSize: true,
      startWithWindows: false,
      startMinimised: false,
    },
  };
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function createId(prefix = 'ora'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildDefaultProfile(): UserProfile {
  const ts = nowIso();
  return {
    id: 'primary',
    name: 'Seeker',
    characterTitle: 'Wandering Scholar',
    avatarId: 'owl',
    bio: 'Charting a quiet universe of study, craft, rest, and curiosity.',
    personalGoals: [
      'Build steady daily study and reading rhythms',
      'Move with care and prioritise restorative rest',
    ],
    level: 1,
    currentXp: 0,
    totalXp: 0,
    spentXp: 0,
    xpToNextLevel: 100,
    hasSeenOpening: false,
    onboardingCompleted: false,
    radarAttributes: [
      { id: 'attr_strength', name: 'Strength', value: 3, maxValue: 10, color: '#F4DB69', visible: true },
      { id: 'attr_speed', name: 'Speed', value: 3, maxValue: 10, color: '#C8DDEB', visible: true },
      { id: 'attr_agility', name: 'Agility', value: 3, maxValue: 10, color: '#D6A6B1', visible: true },
      { id: 'attr_intelligence', name: 'Intelligence', value: 4, maxValue: 10, color: '#8C75C7', visible: true },
      { id: 'attr_stamina', name: 'Stamina', value: 3, maxValue: 10, color: '#E8DFC9', visible: true },
    ],
    createdAt: ts,
    updatedAt: ts,
  };
}

export function buildDefaultSettings(): UserSettings {
  const ts = nowIso();
  return {
    id: 'primary',
    activeThemeId: 'midnight-tavern',
    reducedMotion: false,
    fontScale: 'md',
    sidebarCollapsed: false,
    units: {
      weight: 'kg',
      length: 'cm',
      volume: 'ml',
      currency: 'INR',
    },
    schedule: {
      universityStart: '09:00',
      universityEnd: '16:00',
      workStart: '',
      workEnd: '',
      curfewTime: '19:00',
      curfewEnabled: true,
      restDays: ['Sunday'],
      availableEquipment: ['Bodyweight only'],
      dailySideQuestLimit: 3,
    },
    notifications: {
      enabled: true,
      dailyAffirmation: true,
      affirmationTime: '08:30',
      eveningReflection: true,
      eveningReflectionTime: '20:30',
      quests: true,
      study: true,
      hydration: true,
      skincare: false,
      almanac: true,
      reading: true,
      habits: true,
      finance: false,
      workouts: true,
      steps: true,
      hydrationIntervalMinutes: 90,
      wakingHoursStart: '07:30',
      wakingHoursEnd: '22:00',
      quietHoursEnabled: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:30',
      frequency: 'balanced',
      catCompanionEnabled: true,
      customCatReminders: [],
      browserNotificationsEnabled: false,
    },
    privacy: {
      journalLockEnabled: false,
      journalPinHash: '',
      hideSensitiveOnDashboard: false,
      showMenstrualTracker: false,
    },
    dashboardLayout: [
      { id: 'character', label: 'Character Overview', visible: true, order: 0 },
      { id: 'hydration', label: 'Celestial Hydration', visible: true, order: 1 },
      { id: 'steps', label: 'Daily Steps & Movement', visible: true, order: 2 },
      { id: 'daily-intentions', label: 'Daily Intentions', visible: true, order: 3 },
      { id: 'constellation', label: 'Daily Constellation', visible: true, order: 4 },
      { id: 'radar', label: 'Mastery Radar', visible: true, order: 5 },
      { id: 'daily-overview', label: 'Daily Overview', visible: true, order: 6 },
      { id: 'current-read', label: 'Current Reading Book', visible: true, order: 7 },
      { id: 'upcoming-workout', label: 'Upcoming Workout', visible: true, order: 8 },
      { id: 'side-quest', label: 'Side Quest Suggestion', visible: true, order: 9 },
      { id: 'treasury', label: 'Treasury Snapshot', visible: true, order: 10 },
      { id: 'upcoming', label: 'Upcoming Events', visible: true, order: 11 },
      { id: 'quick-actions', label: 'Quick Actions', visible: true, order: 12 },
    ],
    hydrationGoalMl: 2000,
    stepsGoalDaily: 8000,
    annualReadingGoal: 12,
    customReadingShelves: [],
    dailyIntentionsByDate: {},
    authorCollections: DEFAULT_AUTHOR_COLLECTIONS,
    companion: buildDefaultCompanionPreferences(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local',
    autoBackupEnabled: false,
    lastVisitedRoute: '/observatory',
    createdAt: ts,
    updatedAt: ts,
  };
}

export async function initializeDatabase(): Promise<void> {
  await db.transaction(
    'rw',
    [db.themes, db.profiles, db.settings, db.notifications],
    async () => {
      for (const theme of BUILT_IN_THEMES) {
        const existing = await db.themes.get(theme.id);
        if (!existing || existing.isBuiltIn) {
          await db.themes.put(theme);
        }
      }

      const profile = await db.profiles.get('primary');
      if (!profile) {
        await db.profiles.put(buildDefaultProfile());
      }

      const settings = await db.settings.get('primary');
      if (!settings) {
        await db.settings.put(buildDefaultSettings());
      } else {
        const defaults = buildDefaultSettings();
        const existingIds = new Set(settings.dashboardLayout.map((w) => w.id));
        const missingWidgets = defaults.dashboardLayout.filter((w) => !existingIds.has(w.id));
        if (
          missingWidgets.length > 0 ||
          settings.hydrationGoalMl === undefined ||
          settings.customReadingShelves === undefined ||
          settings.authorCollections === undefined ||
          settings.notifications.catCompanionEnabled === undefined
        ) {
          const mergedLayout = [...settings.dashboardLayout, ...missingWidgets].map((w, idx) => ({
            ...w,
            order: idx,
          }));
          await db.settings.update('primary', {
            dashboardLayout: mergedLayout,
            hydrationGoalMl: settings.hydrationGoalMl ?? 2000,
            annualReadingGoal: settings.annualReadingGoal ?? 12,
            customReadingShelves: settings.customReadingShelves ?? [],
            dailyIntentionsByDate: settings.dailyIntentionsByDate ?? {},
            authorCollections: settings.authorCollections ?? DEFAULT_AUTHOR_COLLECTIONS,
            timezone: settings.timezone ?? defaults.timezone,
            autoBackupEnabled: settings.autoBackupEnabled ?? false,
            notifications: {
              ...defaults.notifications,
              ...settings.notifications,
            },
          });
        }
      }

      const notifCount = await db.notifications.count();
      if (notifCount === 0) {
        const ts = nowIso();
        const welcome: AppNotification = {
          id: createId('notif'),
          title: 'Lantern Lit at Oraculum',
          message:
            'Your personal universe is stored privately in this browser. Customise your profile, curfew, and theme anytime in Settings.',
          category: 'system',
          read: false,
          actionRoute: '/settings',
          createdAt: ts,
          updatedAt: ts,
        };
        await db.notifications.put(welcome);
      }
    }
  );
}
