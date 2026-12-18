import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Coins,
  Compass,
  Dumbbell,
  Eye,
  EyeOff,
  Feather,
  GraduationCap,
  HeartPulse,
  LayoutGrid,
  Palette,
  PiggyBank,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { buildDefaultSettings, createId } from '../data/seed';
import { almanacRepository } from '../data/repositories/almanacRepository';
import { academyRepository } from '../data/repositories/academyRepository';
import { guildRepository, type SideQuestTemplate } from '../data/repositories/guildRepository';
import { treasuryRepository } from '../data/repositories/treasuryRepository';
import { sanctuaryRepository } from '../data/repositories/sanctuaryRepository';
import { athenaeumRepository } from '../data/repositories/athenaeumRepository';
import { computeBookProgress } from '../data/tbrSeed';
import {
  computeDailyBudgetSummary,
  computeSavingsSummary,
  formatCurrency,
  getLocalDateKey,
  getMonthKey,
  type DailyBudgetSummary,
  type SavingsSummary,
} from '../data/treasuryCalculations';
import type {
  AcademicDeadline,
  CalendarEvent,
  DashboardWidgetConfig,
  HabitItem,
  ReadingBook,
  TaskItem,
  WorkoutSession,
} from '../types/models';
import { AvatarEmblem } from '../components/celestial/CelestialArt';
import { BookCoverArt } from '../components/athenaeum/BookCoverArt';
import { HydrationWidget } from '../components/observatory/HydrationWidget';
import { StepsWidget } from '../components/observatory/StepsWidget';
import { MasteryRadarChart } from '../components/observatory/MasteryRadarChart';
import { DailyConstellationWidget } from '../components/observatory/DailyConstellationWidget';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/FormFields';
import { Modal } from '../components/ui/Modal';

export function ObservatoryPage() {
  const { profile, settings, activeTheme, updateSettings, refreshProfile } = useApp();
  const { showToast } = useToast();

  const todayKey = getLocalDateKey();
  const monthKey = getMonthKey(todayKey);
  const currency = settings?.units.currency ?? 'INR';

  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [deadlines, setDeadlines] = useState<AcademicDeadline[]>([]);
  const [sideQuest, setSideQuest] = useState<SideQuestTemplate | null>(null);
  const [studyMinToday, setStudyMinToday] = useState(0);
  const [workoutsCount, setWorkoutsCount] = useState(0);
  const [latestWorkout, setLatestWorkout] = useState<WorkoutSession | null>(null);
  const [scheduledWorkouts, setScheduledWorkouts] = useState<CalendarEvent[]>([]);
  const [readingPagesToday, setReadingPagesToday] = useState(0);
  const [primaryBook, setPrimaryBook] = useState<ReadingBook | null>(null);
  const [libraryBookCount, setLibraryBookCount] = useState(0);
  const [obsPageLog, setObsPageLog] = useState('15');
  const [intentionDraft, setIntentionDraft] = useState('');
  const [treasurySnap, setTreasurySnap] = useState<{
    daily: DailyBudgetSummary;
    savings: SavingsSummary;
  } | null>(null);

  const loadDashboardData = useCallback(async () => {
    const [
      loadedTasks,
      loadedHabits,
      loadedEvents,
      loadedDeadlines,
      studySessions,
      workoutSessions,
      scheduledW,
      readingSessions,
      allBooks,
      tConfig,
      tTxs,
      tGoals,
      tContribs,
    ] = await Promise.all([
      almanacRepository.listTasks(),
      almanacRepository.listHabits(),
      almanacRepository.listEvents(),
      academyRepository.listDeadlines(),
      academyRepository.listSessions(),
      sanctuaryRepository.listWorkoutSessions(),
      sanctuaryRepository.listScheduledWorkouts(),
      athenaeumRepository.listSessions(),
      athenaeumRepository.listBooks(),
      treasuryRepository.getConfig(),
      treasuryRepository.listTransactions(),
      treasuryRepository.listSavingsGoals(),
      treasuryRepository.listSavingsContributions(),
    ]);

    setTasks(loadedTasks);
    setHabits(loadedHabits);
    setEvents(loadedEvents);
    setDeadlines(loadedDeadlines);
    setStudyMinToday(
      studySessions.filter((s) => s.date === todayKey).reduce((sum, s) => sum + s.durationMin, 0)
    );
    setWorkoutsCount(workoutSessions.length);
    setLatestWorkout(workoutSessions[0] ?? null);
    setScheduledWorkouts(scheduledW);
    setReadingPagesToday(
      readingSessions.filter((s) => s.date === todayKey).reduce((sum, s) => sum + s.pagesRead, 0)
    );
    setLibraryBookCount(allBooks.length);
    setPrimaryBook(allBooks.find((b) => b.isPrimaryCurrentRead === true) ?? null);
    setTreasurySnap({
      daily: computeDailyBudgetSummary(tTxs, tConfig.dailyBudget, todayKey),
      savings: computeSavingsSummary(tGoals, tContribs, tConfig.monthlySavingsTarget, monthKey),
    });
  }, [monthKey, todayKey]);

  const rollSideQuest = useCallback(async () => {
    if (!settings) return;
    const picked = await guildRepository.suggestSideQuest({
      schedule: settings.schedule,
      excludeTemplateId: sideQuest?.id,
    });
    setSideQuest(picked);
  }, [settings, sideQuest?.id]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (settings && !sideQuest) {
      void rollSideQuest();
    }
  }, [settings, sideQuest, rollSideQuest]);

  const orderedWidgets = useMemo(() => {
    const base = [...(settings?.dashboardLayout ?? buildDefaultSettings().dashboardLayout)];
    // Non-destructively ensure 'steps' widget is present for existing profiles right after 'hydration'
    if (!base.some((w) => w.id === 'steps')) {
      const hydIdx = base.findIndex((w) => w.id === 'hydration');
      const hydOrder = hydIdx >= 0 ? base[hydIdx].order : 1.5;
      base.push({ id: 'steps', label: 'Daily Steps & Movement', visible: true, order: hydOrder + 0.5 });
    }
    return base.sort((a, b) => a.order - b.order);
  }, [settings?.dashboardLayout]);

  const moveWidget = async (id: string, dir: -1 | 1) => {
    const list = [...orderedWidgets];
    const idx = list.findIndex((w) => w.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    const normalized = list.map((w, i) => ({ ...w, order: i }));
    await updateSettings({ dashboardLayout: normalized });
  };

  const toggleWidgetVisibility = async (id: string) => {
    const normalized = orderedWidgets.map((w) =>
      w.id === id ? { ...w, visible: !w.visible } : w
    );
    await updateSettings({ dashboardLayout: normalized });
  };

  const resetWidgets = async () => {
    await updateSettings({ dashboardLayout: buildDefaultSettings().dashboardLayout });
    showToast('Dashboard layout restored to default.', 'info');
  };

  if (!profile || !settings) return null;

  const openTasks = tasks.filter((t) => !t.completed).slice(0, 5);
  const activeHabits = habits.filter((h) => !h.paused).slice(0, 5);
  const upcomingItems = [
    ...deadlines
      .filter((d) => !d.completed)
      .map((d) => ({ id: d.id, title: d.title, date: d.dueAt.slice(0, 10), badge: d.kind, route: '/academy' })),
    ...events
      .filter((e) => e.startAt.slice(0, 10) >= todayKey)
      .map((e) => ({ id: e.id, title: e.title, date: e.startAt.slice(0, 10), badge: e.category, route: '/almanac' })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  const renderWidget = (widget: DashboardWidgetConfig): React.ReactNode => {
    if (!widget.visible) return null;

    switch (widget.id) {
      case 'character':
        return (
          <Card
            key={widget.id}
            variant="celestial"
            ornate
            padding="lg"
            className="watercolor-wash-hero watercolor-paper stardust-overlay"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <AvatarEmblem
                  avatarId={profile.avatarId}
                  avatarDataUrl={profile.avatarDataUrl}
                  size={60}
                />
                <div>
                  <p className="text-xs tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
                    Welcome back, {profile.name}
                  </p>
                  <h3 className="font-heading text-2xl font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    {profile.characterTitle}
                  </h3>
                  {profile.bio && (
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {profile.bio}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="starlight">Level {profile.level}</Badge>
                <Link
                  to="/guild"
                  className="text-xs font-medium underline underline-offset-4 hover:opacity-85"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Guild Sheet →
                </Link>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                <span>XP Progress</span>
                <span>
                  {profile.currentXp} / {profile.xpToNextLevel} XP ({profile.totalXp} total)
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((profile.currentXp / Math.max(1, profile.xpToNextLevel)) * 100))}%`,
                    background: 'linear-gradient(90deg, var(--accent-arcane), var(--accent-primary))',
                  }}
                />
              </div>
            </div>

            <div className="celestial-divider my-3.5 text-[10px]">✦</div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                to="/settings?tab=appearance"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors hover:brightness-110"
                style={{ background: 'var(--surface-accent-soft)', border: '1px solid var(--border-brass)', color: 'var(--text-primary)' }}
              >
                <Palette className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>{activeTheme.name}</span>
              </Link>
              <Link
                to="/settings?tab=schedule"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors hover:brightness-110"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                <Clock className="h-3.5 w-3.5" style={{ color: 'var(--accent-arcane)' }} />
                <span>{settings.schedule.curfewEnabled ? `Curfew ${settings.schedule.curfewTime}` : 'Flexible curfew'}</span>
              </Link>
              <Link
                to="/settings?tab=units"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors hover:brightness-110"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                <span>{settings.units.weight} · {settings.units.volume} · {settings.units.currency}</span>
              </Link>
            </div>
          </Card>
        );

      case 'daily-intentions': {
        const intentionsMap = settings.dailyIntentionsByDate ?? {};
        const todayIntentions = intentionsMap[todayKey] ?? [];
        const saveTodayIntentions = async (nextList: typeof todayIntentions) => {
          await updateSettings({
            dailyIntentionsByDate: { ...intentionsMap, [todayKey]: nextList },
          });
        };
        return (
          <Card key={widget.id} variant="midnight" padding="lg" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="font-heading text-xl font-semibold">Daily Intentions</h3>
              </div>
              <Badge>{todayIntentions.filter((i) => i.done).length} / {todayIntentions.length} fulfilled</Badge>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!intentionDraft.trim()) return;
                await saveTodayIntentions([
                  ...todayIntentions,
                  { id: createId('int'), text: intentionDraft.trim(), done: false },
                ]);
                setIntentionDraft('');
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="Set a calm intention for today..."
                value={intentionDraft}
                onChange={(e) => setIntentionDraft(e.target.value)}
                className="text-xs"
              />
              <Button type="submit" size="sm" variant="primary">Add</Button>
            </form>
            {todayIntentions.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                No intentions written for {todayKey} yet — focus on one gentle priority.
              </p>
            ) : (
              <div className="space-y-1.5">
                {todayIntentions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void saveTodayIntentions(
                          todayIntentions.map((i) =>
                            i.id === item.id ? { ...i, done: !i.done } : i
                          )
                        )
                      }
                      className="flex flex-1 cursor-pointer items-center gap-2 text-left"
                    >
                      {item.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 opacity-55" />
                      )}
                      <span className={item.done ? 'line-through opacity-65' : ''}>{item.text}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.text}`}
                      onClick={() =>
                        void saveTodayIntentions(todayIntentions.filter((i) => i.id !== item.id))
                      }
                      className="cursor-pointer opacity-60 hover:opacity-100"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      }

      case 'hydration':
        return <HydrationWidget key={widget.id} onHydrationChange={refreshProfile} />;

      case 'steps':
        return <StepsWidget key={widget.id} onStepsChange={refreshProfile} />;

      case 'constellation':
        return <DailyConstellationWidget key={widget.id} />;

      case 'radar':
        return <MasteryRadarChart key={widget.id} />;

      case 'daily-overview':
        return (
          <Card key={widget.id} variant="midnight" padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold">Today’s Overview</h3>
              <Link to="/almanac" className="text-xs font-medium hover:underline" style={{ color: 'var(--accent-primary)' }}>
                Open Almanac →
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
              <Link to="/academy" className="rounded-xl p-3 hover:bg-white/5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <div className="opacity-70">Study Today</div>
                <div className="mt-1 text-base font-bold" style={{ color: 'var(--accent-arcane)' }}>
                  {studyMinToday} min
                </div>
              </Link>
              <Link to="/sanctuary" className="rounded-xl p-3 hover:bg-white/5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <div className="opacity-70">Workouts</div>
                <div className="mt-1 text-base font-bold" style={{ color: 'var(--accent-blush)' }}>
                  {workoutsCount} logged
                </div>
              </Link>
              <Link to="/athenaeum" className="rounded-xl p-3 hover:bg-white/5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <div className="opacity-70">Pages Today</div>
                <div className="mt-1 text-base font-bold" style={{ color: 'var(--text-secondary)' }}>
                  {readingPagesToday} pp
                </div>
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                  Open Tasks ({openTasks.length})
                </p>
                {openTasks.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    No pending tasks. Add one in The Almanac anytime.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {openTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={async () => {
                          await almanacRepository.toggleTaskComplete(task.id);
                          await loadDashboardData();
                          await refreshProfile();
                          showToast(`Completed "${task.title}" (+15 XP).`, 'success');
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-white/5"
                        style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                      >
                        <Circle className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        <span className="truncate flex-1">{task.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                  Daily Habits ({activeHabits.length})
                </p>
                {activeHabits.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    No habits added yet. Create gentle habits in The Almanac.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {activeHabits.map((habit) => {
                      const doneToday = habit.completedDates.includes(todayKey);
                      return (
                        <button
                          key={habit.id}
                          type="button"
                          onClick={async () => {
                            const res = await almanacRepository.toggleHabitDate(habit.id, todayKey);
                            await loadDashboardData();
                            await refreshProfile();
                            if (res.xpAwarded) showToast(`Habit checked (+10 XP).`, 'success');
                          }}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-white/5"
                          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                        >
                          {doneToday ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                          ) : (
                            <Circle className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          )}
                          <span className="truncate flex-1">{habit.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </Card>
        );

      case 'current-read': {
        const bookProg = primaryBook
          ? computeBookProgress(primaryBook.currentPage, primaryBook.totalPages)
          : null;
        return (
          <Card key={widget.id} variant="midnight" ornate padding="lg" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="font-heading text-xl font-semibold">Current Reading Book</h3>
              </div>
              <Link to="/athenaeum" className="text-xs font-medium hover:underline" style={{ color: 'var(--accent-primary)' }}>
                Open Athenaeum →
              </Link>
            </div>

            {primaryBook && bookProg ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <BookCoverArt
                  title={primaryBook.title}
                  author={primaryBook.author}
                  coverColor={primaryBook.coverColor}
                  spinePalette={primaryBook.spinePalette}
                  coverMotif={primaryBook.coverMotif}
                  compact
                />
                <div className="flex-1 space-y-2">
                  <div>
                    <div className="font-heading text-lg font-bold">{primaryBook.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      by {primaryBook.author} · {readingPagesToday} pp read today
                    </div>
                  </div>
                  <div className="flex justify-between text-xs">
                    {bookProg.hasPageCount ? (
                      <span>
                        {bookProg.completed} / {primaryBook.totalPages} pages ({bookProg.remaining} left)
                      </span>
                    ) : (
                      <span>{bookProg.completed} pages logged</span>
                    )}
                    {bookProg.percent !== null && (
                      <span style={{ color: 'var(--accent-primary)' }}>{bookProg.percent}%</span>
                    )}
                  </div>
                  {bookProg.percent !== null && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-input)' }}>
                      <div className="h-full rounded-full" style={{ width: `${bookProg.percent}%`, background: 'var(--accent-primary)' }} />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <Input
                      type="number"
                      min="1"
                      aria-label="Pages read today"
                      value={obsPageLog}
                      onChange={(e) => setObsPageLog(e.target.value)}
                      className="w-20 py-1 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={async () => {
                        const pages = Math.max(1, Number(obsPageLog) || 10);
                        const res = await athenaeumRepository.logReadingPages(primaryBook.id, pages, todayKey);
                        await loadDashboardData();
                        await refreshProfile();
                        showToast(
                          res.xpAwarded ? `Logged ${pages} pages (+XP).` : `Logged ${pages} pages.`,
                          'success'
                        );
                      }}
                    >
                      Log Pages
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 text-xs" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>
                  No primary book selected yet ({libraryBookCount} volumes awaiting on your shelves).
                </span>
                <Link to="/athenaeum">
                  <Button size="sm" variant="secondary">Choose Current Read</Button>
                </Link>
              </div>
            )}
          </Card>
        );
      }

      case 'upcoming-workout': {
        const nextScheduled = scheduledWorkouts.find(
          (ev) => !ev.completed && ev.startAt.slice(0, 10) >= todayKey
        );
        return (
          <Card key={widget.id} variant="midnight" padding="lg" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Dumbbell className="h-4 w-4" style={{ color: 'var(--accent-blush)' }} />
                <h3 className="font-heading text-xl font-semibold">Movement & Upcoming Workout</h3>
              </div>
              <Link to="/sanctuary" className="text-xs font-medium hover:underline" style={{ color: 'var(--accent-primary)' }}>
                Open Sanctuary →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl p-3 text-xs" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <div className="uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Next Scheduled Session
                </div>
                {nextScheduled ? (
                  <>
                    <div className="mt-1 text-sm font-semibold">{nextScheduled.title}</div>
                    <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {nextScheduled.startAt.slice(0, 10)} · {nextScheduled.startAt.slice(11, 16) || 'Anytime'}
                    </div>
                  </>
                ) : (
                  <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                    None scheduled yet — plan or start a routine in The Sanctuary.
                  </div>
                )}
              </div>
              <div className="rounded-xl p-3 text-xs" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
                <div className="uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Latest Completed ({workoutsCount} total)
                </div>
                {latestWorkout ? (
                  <>
                    <div className="mt-1 text-sm font-semibold">{latestWorkout.planName}</div>
                    <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {latestWorkout.startedAt.slice(0, 10)} · {latestWorkout.durationMin}m
                    </div>
                  </>
                ) : (
                  <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                    No sessions logged yet.
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      }

      case 'side-quest':
        return (
          <Card key={widget.id} variant="midnight" padding="lg" className="watercolor-wash-card stardust-overlay">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="arcane">Optional Adventure</Badge>
                {sideQuest && <Badge>{sideQuest.category} · {sideQuest.durationMin}m</Badge>}
              </div>
              <Button size="sm" variant="ghost" onClick={rollSideQuest}>
                Surprise Me
              </Button>
            </div>

            {sideQuest ? (
              <div className="mt-3 space-y-3">
                <h3 className="font-heading text-xl font-semibold">{sideQuest.title}</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {sideQuest.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={async () => {
                      await guildRepository.recordSideQuestAction(sideQuest, 'completed');
                      await refreshProfile();
                      showToast(`Side quest completed! +${sideQuest.xpReward} XP.`, 'success');
                      await rollSideQuest();
                    }}
                  >
                    Complete (+{sideQuest.xpReward} XP)
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await guildRepository.recordSideQuestAction(sideQuest, 'accepted');
                      showToast('Added to your Quest Board in The Guild.', 'info');
                      await rollSideQuest();
                    }}
                  >
                    Accept to Board
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await guildRepository.recordSideQuestAction(sideQuest, 'skipped');
                      await rollSideQuest();
                    }}
                  >
                    Skip
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
                No matching side quests for current constraints.
              </p>
            )}
          </Card>
        );

      case 'treasury':
        return treasurySnap ? (
          <Card key={widget.id} variant="midnight" padding="lg" className="watercolor-wash-treasury">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge tone="starlight">The Treasury</Badge>
                <h3 className="font-heading mt-1 text-xl font-semibold">
                  Daily Allowance & Monthly Savings
                </h3>
              </div>
              <Link to="/treasury">
                <Button variant="primary" size="sm" icon={<Coins className="h-3.5 w-3.5" />}>
                  Open Treasury
                </Button>
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl p-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Spent Today</div>
                <div className="font-heading mt-1 text-xl font-bold">
                  {formatCurrency(treasurySnap.daily.spentToday, currency)}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  of {formatCurrency(treasurySnap.daily.dailyBudget, currency)}
                </div>
              </div>
              <div className="rounded-xl p-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {treasurySnap.daily.isExceeded ? 'Exceeded By' : 'Remaining Today'}
                </div>
                <div
                  className="font-heading mt-1 text-xl font-bold"
                  style={{ color: treasurySnap.daily.isExceeded ? 'var(--accent-blush)' : 'var(--accent-primary)' }}
                >
                  {treasurySnap.daily.isExceeded
                    ? formatCurrency(treasurySnap.daily.exceededBy, currency)
                    : formatCurrency(treasurySnap.daily.remainingToday, currency)}
                </div>
              </div>
              <div className="rounded-xl p-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <PiggyBank className="h-3.5 w-3.5" style={{ color: 'var(--accent-arcane)' }} />
                  Saved This Month
                </div>
                <div className="font-heading mt-1 text-xl font-bold" style={{ color: 'var(--accent-arcane)' }}>
                  {formatCurrency(treasurySnap.savings.savedThisMonth, currency)}
                </div>
              </div>
            </div>
          </Card>
        ) : null;

      case 'upcoming':
        return (
          <Card key={widget.id} variant="midnight" padding="lg">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-heading text-xl font-semibold">Upcoming Events & Deadlines</h3>
              <Link to="/almanac" className="text-xs hover:underline" style={{ color: 'var(--accent-primary)' }}>
                Calendar →
              </Link>
            </div>
            {upcomingItems.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                No upcoming deadlines or events scheduled. Add items in The Almanac or Academy.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingItems.map((item) => (
                  <Link
                    key={item.id}
                    to={item.route}
                    className="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 hover:bg-white/5"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CalendarDays className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      <span className="truncate text-sm font-medium">{item.title}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <Badge>{item.badge}</Badge>
                      <span style={{ color: 'var(--text-muted)' }}>{item.date}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        );

      case 'quick-actions':
        return (
          <Card key={widget.id} variant="midnight" padding="lg">
            <h3 className="font-heading mb-3 text-xl font-semibold">Explore All Realms</h3>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Write in Scriptorium', sub: 'Monthly book journal', to: '/scriptorium', icon: Feather, color: 'var(--accent-primary)' },
                { label: 'Log Workout / Sleep', sub: 'The Sanctuary', to: '/sanctuary', icon: HeartPulse, color: 'var(--accent-blush)' },
                { label: 'Start Study Timer', sub: 'The Academy', to: '/academy', icon: GraduationCap, color: 'var(--accent-arcane)' },
                { label: 'Log Pages Read', sub: 'The Athenaeum', to: '/athenaeum', icon: BookOpen, color: 'var(--text-secondary)' },
                { label: 'Add Task / Event', sub: 'The Almanac', to: '/almanac', icon: CalendarDays, color: 'var(--text-secondary)' },
                { label: 'Record Expense', sub: 'The Treasury', to: '/treasury', icon: Coins, color: 'var(--accent-primary)' },
                { label: 'Quest Board', sub: 'The Guild', to: '/guild', icon: Shield, color: 'var(--accent-arcane)' },
                { label: 'Theme & Backup', sub: 'Settings', to: '/settings', icon: Compass, color: 'var(--accent-primary)' },
              ].map((action) => {
                const ActionIcon = action.icon;
                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="flex items-center gap-2.5 rounded-xl p-3 transition-colors hover:bg-white/5"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <ActionIcon className="h-4 w-4 shrink-0" style={{ color: action.color }} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{action.label}</div>
                      <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {action.sub}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Watercolour Hero Banner */}
      <div
        className="stardust-overlay relative overflow-hidden rounded-2xl border"
        style={{ borderColor: 'var(--border-brass)', background: 'var(--bg-surface)' }}
      >
        <img
          src="/art/observatory-cat.jpg"
          alt="Watercolour illustration of a black cat beside a telescope beneath a starry sky"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-55"
        />
        <div className="art-banner-scrim relative z-10 flex flex-col justify-between gap-4 p-6 sm:p-7 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <Badge tone="starlight">Home Dashboard</Badge>
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">
              The Observatory
            </h2>
            <p className="max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Welcome back, {profile.name}. Your next chapter awaits beneath a quiet midnight sky.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<LayoutGrid className="h-3.5 w-3.5" />}
              onClick={() => setCustomiseOpen(true)}
            >
              Customise Widgets
            </Button>
            <Link to="/welcome">
              <Button size="sm" variant="ghost" icon={<Sparkles className="h-3.5 w-3.5" />}>
                Opening Screen
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Ordered & Customisable Dashboard Widgets (pairing Hydration & Steps side-by-side when adjacent) */}
      <div className="space-y-5">
        {(() => {
          const nodes: React.ReactNode[] = [];
          for (let i = 0; i < orderedWidgets.length; i += 1) {
            const cur = orderedWidgets[i];
            const nxt = orderedWidgets[i + 1];
            const isWellnessPair =
              cur?.visible &&
              nxt?.visible &&
              ((cur.id === 'hydration' && nxt.id === 'steps') ||
                (cur.id === 'steps' && nxt.id === 'hydration'));
            if (isWellnessPair && nxt) {
              nodes.push(
                <div key={`pair-${cur.id}-${nxt.id}`} className="grid gap-5 xl:grid-cols-2">
                  {renderWidget(cur)}
                  {renderWidget(nxt)}
                </div>
              );
              i += 1;
              continue;
            }
            const rendered = renderWidget(cur);
            if (rendered) nodes.push(rendered);
          }
          return nodes;
        })()}
      </div>

      {/* Customise Dashboard Modal */}
      <Modal
        open={customiseOpen}
        onClose={() => setCustomiseOpen(false)}
        title="Customise Observatory Widgets"
        subtitle="Reorder or hide dashboard cards — changes persist automatically"
      >
        <div className="space-y-2.5">
          {orderedWidgets.map((w, idx) => (
            <div
              key={w.id}
              className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
            >
              <span className="text-sm font-medium">{w.label}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveWidget(w.id, -1)}
                  aria-label={`Move ${w.label} up`}
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === orderedWidgets.length - 1}
                  onClick={() => moveWidget(w.id, 1)}
                  aria-label={`Move ${w.label} down`}
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleWidgetVisibility(w.id)}
                  aria-label={w.visible ? `Hide ${w.label}` : `Show ${w.label}`}
                  className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                  style={{ color: w.visible ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                >
                  {w.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}

          <div className="flex justify-between pt-3">
            <Button
              size="sm"
              variant="ghost"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={resetWidgets}
            >
              Restore Default
            </Button>
            <Button size="sm" variant="primary" onClick={() => setCustomiseOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
