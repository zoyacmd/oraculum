import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { initializeDatabase } from '../data/seed';
import { applyThemeToDocument, BUILT_IN_THEMES } from '../data/themes';
import { profileRepository } from '../data/repositories/profileRepository';
import { settingsRepository } from '../data/repositories/settingsRepository';
import { themeRepository } from '../data/repositories/themeRepository';
import { notificationRepository } from '../data/repositories/notificationRepository';
import type {
  AppNotification,
  ThemeDefinition,
  ThemeTokens,
  UserProfile,
  UserSettings,
} from '../types/models';

interface AppContextValue {
  isReady: boolean;
  initError: string | null;
  profile: UserProfile | null;
  settings: UserSettings | null;
  themes: ThemeDefinition[];
  activeTheme: ThemeDefinition;
  notifications: AppNotification[];
  unreadCount: number;
  updateProfile: (patch: Partial<Omit<UserProfile, 'id' | 'createdAt'>>) => Promise<UserProfile>;
  updateSettings: (patch: Partial<Omit<UserSettings, 'id' | 'createdAt'>>) => Promise<UserSettings>;
  selectTheme: (themeId: string) => Promise<void>;
  saveCustomTheme: (input: {
    id?: string;
    name: string;
    description: string;
    mode: 'dark' | 'light';
    tokens: ThemeTokens;
  }) => Promise<ThemeDefinition>;
  deleteCustomTheme: (themeId: string) => Promise<void>;
  addNotification: (input: {
    title: string;
    message: string;
    category: AppNotification['category'];
    actionRoute?: string;
  }) => Promise<AppNotification>;
  markNotificationRead: (id: string) => Promise<void>;
  snoozeNotification: (id: string, minutes?: number) => Promise<void>;
  dismissNotification: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [themes, setThemes] = useState<ThemeDefinition[]>(BUILT_IN_THEMES);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadAll = useCallback(async () => {
    await initializeDatabase();
    const [loadedProfile, loadedSettings, loadedThemes, loadedNotifications] = await Promise.all([
      profileRepository.getProfile(),
      settingsRepository.getSettings(),
      themeRepository.listThemes(),
      notificationRepository.listNotifications(),
    ]);
    setProfile(loadedProfile);
    setSettings(loadedSettings);
    setThemes(loadedThemes);
    setNotifications(loadedNotifications);
  }, []);

  useEffect(() => {
    let active = true;
    loadAll()
      .then(() => {
        if (active) setIsReady(true);
      })
      .catch((err: unknown) => {
        if (active) {
          setInitError(err instanceof Error ? err.message : 'Unable to open local Oraculum storage.');
          setIsReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [loadAll]);

  const activeTheme = useMemo(() => {
    if (!settings) return BUILT_IN_THEMES[0];
    return themes.find((t) => t.id === settings.activeThemeId) ?? BUILT_IN_THEMES[0];
  }, [themes, settings]);

  useEffect(() => {
    if (!settings) return;
    applyThemeToDocument(activeTheme, settings);
  }, [activeTheme, settings]);

  const updateProfile = useCallback(
    async (patch: Partial<Omit<UserProfile, 'id' | 'createdAt'>>) => {
      const updated = await profileRepository.updateProfile(patch);
      setProfile(updated);
      return updated;
    },
    []
  );

  const updateSettings = useCallback(
    async (patch: Partial<Omit<UserSettings, 'id' | 'createdAt'>>) => {
      const updated = await settingsRepository.updateSettings(patch);
      setSettings(updated);
      return updated;
    },
    []
  );

  const selectTheme = useCallback(
    async (themeId: string) => {
      await updateSettings({ activeThemeId: themeId });
    },
    [updateSettings]
  );

  const saveCustomTheme = useCallback(
    async (input: {
      id?: string;
      name: string;
      description: string;
      mode: 'dark' | 'light';
      tokens: ThemeTokens;
    }) => {
      const saved = await themeRepository.saveCustomTheme(input);
      const list = await themeRepository.listThemes();
      setThemes(list);
      await updateSettings({ activeThemeId: saved.id });
      return saved;
    },
    [updateSettings]
  );

  const deleteCustomTheme = useCallback(
    async (themeId: string) => {
      await themeRepository.deleteCustomTheme(themeId);
      const list = await themeRepository.listThemes();
      setThemes(list);
      if (settings?.activeThemeId === themeId) {
        await updateSettings({ activeThemeId: BUILT_IN_THEMES[0].id });
      }
    },
    [settings?.activeThemeId, updateSettings]
  );

  const addNotification = useCallback(
    async (input: {
      title: string;
      message: string;
      category: AppNotification['category'];
      actionRoute?: string;
    }) => {
      const created = await notificationRepository.addNotification(input);
      setNotifications((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const markNotificationRead = useCallback(async (id: string) => {
    await notificationRepository.markRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const snoozeNotification = useCallback(async (id: string, minutes = 30) => {
    const snoozedUntil = await notificationRepository.snoozeNotification(id, minutes);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, snoozedUntil } : n)));
  }, []);

  const dismissNotification = useCallback(async (id: string) => {
    await notificationRepository.dismissNotification(id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await notificationRepository.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(async () => {
    await notificationRepository.clearAll();
    setNotifications([]);
  }, []);

  const refreshProfile = useCallback(async () => {
    const loaded = await profileRepository.getProfile();
    setProfile(loaded);
  }, []);

  const unreadCount = useMemo(() => {
    const nowIso = new Date().toISOString();
    return notifications.filter((n) => !n.read && (!n.snoozedUntil || n.snoozedUntil <= nowIso)).length;
  }, [notifications]);

  const value: AppContextValue = {
    isReady,
    initError,
    profile,
    settings,
    themes,
    activeTheme,
    notifications,
    unreadCount,
    updateProfile,
    updateSettings,
    selectTheme,
    saveCustomTheme,
    deleteCustomTheme,
    addNotification,
    markNotificationRead,
    snoozeNotification,
    dismissNotification,
    markAllNotificationsRead,
    clearNotifications,
    refreshProfile,
    refreshAll: loadAll,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
