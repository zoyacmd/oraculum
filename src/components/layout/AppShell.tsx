import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Cat,
  Clock,
  Menu,
  MoonStar,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings as SettingsIcon,
  X,
} from 'lucide-react';
import {
  MOBILE_PRIMARY_IDS,
  PRIMARY_REALMS,
  REALMS,
  RPG_REALMS,
  getRealmByRoute,
} from '../../config/realms';
import { useApp } from '../../context/AppContext';
import { useStudyTimer } from '../../context/StudyTimerContext';
import { broadcastRealmState } from '../../data/companionBridge';
import { AvatarEmblem, StarfieldBackdrop } from '../celestial/CelestialArt';
import { EnchantedCatCompanion } from '../companion/EnchantedCatCompanion';
import { GlobalSearchModal, NotificationsModal, QuickAddModal } from './GlobalModals';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, settings, themes, activeTheme, unreadCount, updateSettings, selectTheme } =
    useApp();
  const { running: timerRunning, formatClock } = useStudyTimer();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [catSummonSignal, setCatSummonSignal] = useState(0);

  const collapsed = settings?.sidebarCollapsed ?? false;
  const activeRealm = getRealmByRoute(location.pathname);
  const isSettings = location.pathname.startsWith('/settings');

  // Persist last visited realm route & sync active realm + quiet-work mode with companion window
  useEffect(() => {
    if (!settings) return;
    if (activeRealm && settings.lastVisitedRoute !== activeRealm.route) {
      void updateSettings({ lastVisitedRoute: activeRealm.route });
    }
    if (activeRealm) {
      broadcastRealmState(
        activeRealm.id,
        timerRunning || activeRealm.id === 'scriptorium'
      );
    }
  }, [activeRealm, settings, timerRunning, updateSettings]);

  // Close open overlays on route change
  useEffect(() => {
    setSearchOpen(false);
    setQuickAddOpen(false);
    setNotifOpen(false);
    setThemeMenuOpen(false);
    setMobileMoreOpen(false);
  }, [location.pathname]);

  // Global keyboard shortcut Ctrl+K / Cmd+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const xpPercent = profile
    ? Math.min(100, Math.round((profile.currentXp / Math.max(1, profile.xpToNextLevel)) * 100))
    : 0;

  const mobilePrimaryRealms = MOBILE_PRIMARY_IDS.map((id) => REALMS.find((r) => r.id === id)!);
  const mobileMoreRealms = REALMS.filter((r) => !MOBILE_PRIMARY_IDS.includes(r.id));

  const pageTitle = isSettings
    ? 'Settings & Customisation'
    : activeRealm?.name ?? 'ORACULUM';
  const pageSubtitle = isSettings
    ? 'Profile, appearance, university schedule, units & privacy'
    : activeRealm?.practicalLabel ?? 'A Personal Universe';

  return (
    <div
      className="relative flex min-h-screen w-full"
      style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <StarfieldBackdrop />

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`relative z-20 hidden shrink-0 flex-col border-r transition-all duration-200 md:flex ${
          collapsed ? 'w-20' : 'w-68'
        }`}
        style={{
          background:
            'linear-gradient(180deg, var(--bg-surface) 0%, color-mix(in srgb, var(--bg-canvas) 65%, var(--bg-surface)) 100%)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'inset -1px 0 0 rgba(184, 212, 232, 0.08)',
        }}
        aria-label="Primary Realm Navigation"
      >
        {/* Brand Header */}
        <div
          className="flex items-center justify-between border-b px-4 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {!collapsed && (
            <button
              type="button"
              onClick={() => navigate('/observatory')}
              className="flex cursor-pointer items-center gap-2.5 text-left"
            >
              <MoonStar className="h-5 w-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <div>
                <div
                  className="font-display text-sm font-bold tracking-[0.16em]"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  ORACULUM
                </div>
                <div className="text-[10px] tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
                  Personal Universe
                </div>
              </div>
            </button>
          )}
          <button
            type="button"
            onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
            className="mx-auto cursor-pointer rounded-lg p-1.5 transition-colors hover:bg-white/5"
            style={{ color: 'var(--text-secondary)', marginLeft: collapsed ? 'auto' : undefined, marginRight: collapsed ? 'auto' : 0 }}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Character Summary Plate */}
        {profile && (
          <div
            className="border-b px-3.5 py-3.5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => navigate('/settings?tab=profile')}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-white/5 ${
                collapsed ? 'justify-center' : ''
              }`}
              title={`${profile.name} — Level ${profile.level}`}
            >
              <AvatarEmblem
                avatarId={profile.avatarId}
                avatarDataUrl={profile.avatarDataUrl}
                size={collapsed ? 36 : 42}
              />
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-semibold">{profile.name}</span>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        background: 'var(--surface-accent-soft)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--border-brass)',
                      }}
                    >
                      Lv. {profile.level}
                    </span>
                  </div>
                  <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {profile.characterTitle}
                  </div>
                  <div className="mt-1.5">
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full"
                      style={{ background: 'var(--surface-tint)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${xpPercent}%`, background: 'var(--accent-primary)' }}
                      />
                    </div>
                    <div
                      className="mt-1 flex justify-between text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span>{profile.currentXp} XP</span>
                      <span>{profile.xpToNextLevel} next</span>
                    </div>
                  </div>
                </div>
              )}
            </button>
          </div>
        )}

        {/* Primary Realms + Guild */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {!collapsed && (
            <p
              className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              The Realms
            </p>
          )}
          {PRIMARY_REALMS.map((realm) => {
            const Icon = realm.icon;
            return (
              <NavLink
                key={realm.id}
                to={realm.route}
                title={collapsed ? `${realm.name} (${realm.practicalLabel})` : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all ${
                    collapsed ? 'justify-center px-2' : ''
                  } ${isActive ? 'font-semibold' : 'hover:bg-white/5'}`
                }
                style={({ isActive }) =>
                  isActive
                    ? {
                        background: 'var(--bg-surface-elevated)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--border-brass)',
                      }
                    : {
                        color: 'var(--text-secondary)',
                        border: '1px solid transparent',
                      }
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate leading-tight">{realm.name}</div>
                    <div className="truncate text-[11px] opacity-70">{realm.practicalLabel}</div>
                  </div>
                )}
              </NavLink>
            );
          })}

          <div className="my-3 h-px" style={{ background: 'var(--border-subtle)' }} />

          {!collapsed && (
            <p
              className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Adventurer’s Wing
            </p>
          )}
          {RPG_REALMS.map((realm) => {
            const Icon = realm.icon;
            return (
              <NavLink
                key={realm.id}
                to={realm.route}
                title={collapsed ? `${realm.name} (${realm.practicalLabel})` : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all ${
                    collapsed ? 'justify-center px-2' : ''
                  } ${isActive ? 'font-semibold' : 'hover:bg-white/5'}`
                }
                style={({ isActive }) =>
                  isActive
                    ? {
                        background: 'var(--bg-surface-elevated)',
                        color: 'var(--accent-arcane)',
                        border: '1px solid rgba(140, 117, 199, 0.45)',
                      }
                    : {
                        color: 'var(--text-secondary)',
                        border: '1px solid transparent',
                      }
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate leading-tight">{realm.name}</div>
                    <div className="truncate text-[11px] opacity-70">{realm.practicalLabel}</div>
                  </div>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Settings Footer */}
        <div className="border-t p-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <NavLink
            to="/settings"
            title={collapsed ? 'Settings' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                collapsed ? 'justify-center px-2' : ''
              } ${isActive ? 'font-semibold' : 'hover:bg-white/5'}`
            }
            style={({ isActive }) =>
              isActive
                ? {
                    background: 'var(--bg-surface-elevated)',
                    color: 'var(--accent-primary)',
                    border: '1px solid var(--border-brass)',
                  }
                : {
                    color: 'var(--text-secondary)',
                    border: '1px solid transparent',
                  }
            }
          >
            <SettingsIcon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Global Header Bar */}
        <header
          className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md sm:px-6"
          style={{
            background: 'color-mix(in srgb, var(--bg-canvas) 82%, transparent)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            {location.pathname !== '/observatory' && (
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="cursor-pointer rounded-lg p-1.5 transition-colors hover:bg-white/5"
                style={{
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="font-heading truncate text-lg font-semibold sm:text-xl">
                {pageTitle}
              </h1>
              <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                {pageSubtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {timerRunning &&
              location.pathname !== '/academy' &&
              location.pathname !== '/athenaeum' && (
                <button
                  type="button"
                  onClick={() => navigate('/academy')}
                  aria-label="Active study timer"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors hover:brightness-110"
                  style={{
                    background: 'rgba(155, 134, 207, 0.2)',
                    border: '1px solid var(--accent-arcane)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatClock()}</span>
                </button>
              )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global Search"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors hover:bg-white/5"
              style={{
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Search</span>
              <kbd
                className="hidden rounded px-1.5 py-0.5 text-[10px] lg:inline"
                style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
              >
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              aria-label="Quick Add"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all hover:brightness-105"
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--text-on-accent)',
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Add</span>
            </button>

            {/* Quick Theme Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeMenuOpen((prev) => !prev)}
                aria-label="Switch Theme"
                title={`Theme: ${activeTheme.name}`}
                className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-white/5"
                style={{
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Palette className="h-4 w-4" />
              </button>
              {themeMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setThemeMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className="absolute right-0 z-40 mt-2 w-60 rounded-xl p-2 shadow-2xl"
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-brass)',
                    }}
                  >
                    <div
                      className="px-2 py-1 text-[10px] font-semibold tracking-wider uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Select Atmosphere
                    </div>
                    <div className="mt-1 space-y-1">
                      {themes.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={async () => {
                            await selectTheme(t.id);
                            setThemeMenuOpen(false);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-white/5"
                          style={{
                            color:
                              t.id === activeTheme.id
                                ? 'var(--accent-primary)'
                                : 'var(--text-primary)',
                          }}
                        >
                          <span className="truncate">{t.name}</span>
                          <span className="flex items-center gap-1">
                            <span
                              className="h-3 w-3 rounded-full border border-white/20"
                              style={{ background: t.tokens.bgCanvas }}
                            />
                            <span
                              className="h-3 w-3 rounded-full border border-white/20"
                              style={{ background: t.tokens.accentPrimary }}
                            />
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setThemeMenuOpen(false);
                        navigate('/settings?tab=appearance');
                      }}
                      className="mt-2 w-full cursor-pointer rounded-lg border-t px-2.5 pt-2 pb-1 text-left text-xs font-medium hover:underline"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      Customise themes →
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Summon / Toggle Black Cat Familiar */}
            <button
              type="button"
              onClick={() => setCatSummonSignal((s) => s + 1)}
              aria-label="Summon Black Cat Companion"
              title="Black Cat Companion"
              className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-white/5"
              style={{
                border: '1px solid var(--border-subtle)',
                color: 'var(--accent-primary)',
              }}
            >
              <Cat className="h-4 w-4" />
            </button>

            {/* Notification Centre Trigger */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notification Centre"
              className="relative cursor-pointer rounded-lg p-2 transition-colors hover:bg-white/5"
              style={{
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold"
                  style={{
                    background: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {profile && (
              <button
                type="button"
                onClick={() => navigate('/settings?tab=profile')}
                aria-label="Profile & Settings"
                className="hidden cursor-pointer items-center gap-2 rounded-full p-0.5 pr-2.5 transition-colors hover:bg-white/5 sm:inline-flex"
                style={{ border: '1px solid var(--border-subtle)' }}
              >
                <AvatarEmblem
                  avatarId={profile.avatarId}
                  avatarDataUrl={profile.avatarDataUrl}
                  size={28}
                />
                <span className="max-w-[90px] truncate text-xs font-medium">{profile.name}</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t px-1 py-1.5 backdrop-blur-md md:hidden"
        style={{
          background: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
        aria-label="Mobile Navigation"
      >
        {mobilePrimaryRealms.map((realm) => {
          const Icon = realm.icon;
          return (
            <NavLink
              key={realm.id}
              to={realm.route}
              className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[10px]"
              style={({ isActive }) => ({
                color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
              })}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{realm.name.replace(/^The /, '')}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-lg py-1 text-[10px]"
          style={{ color: mobileMoreOpen ? 'var(--accent-primary)' : 'var(--text-muted)' }}
        >
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            className="relative z-10 max-h-[82vh] w-full overflow-y-auto rounded-t-2xl p-5"
            style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-brass)',
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {profile && (
                  <>
                    <AvatarEmblem
                      avatarId={profile.avatarId}
                      avatarDataUrl={profile.avatarDataUrl}
                      size={40}
                    />
                    <div>
                      <div className="text-sm font-semibold">{profile.name}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Lv. {profile.level} · {profile.characterTitle}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="cursor-pointer rounded-lg p-1.5"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {mobileMoreRealms.map((realm) => {
                const Icon = realm.icon;
                return (
                  <button
                    key={realm.id}
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      navigate(realm.route);
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl p-3 text-left"
                    style={{
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" style={{ color: realm.accentColor }} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{realm.name}</div>
                      <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {realm.practicalLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  navigate('/settings');
                }}
                className="col-span-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl p-3 text-sm font-semibold"
                style={{
                  background: 'var(--surface-accent-soft)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--border-brass)',
                }}
              >
                <SettingsIcon className="h-4 w-4" />
                Settings, Themes & Backup
              </button>
            </div>
          </div>
        </div>
      )}

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <NotificationsModal open={notifOpen} onClose={() => setNotifOpen(false)} />
      <EnchantedCatCompanion
        summonSignal={catSummonSignal}
        onOpenNotifications={() => setNotifOpen(true)}
      />
    </div>
  );
}

export function AppShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
