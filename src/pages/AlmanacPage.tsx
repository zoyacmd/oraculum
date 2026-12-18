import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ListTodo,
  Pencil,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import {
  formatHumanDate,
  MONTH_NAMES,
  parseDateKeyParts,
  stepDateKey,
} from '../data/monthlyJournalMath';
import { almanacRepository } from '../data/repositories/almanacRepository';
import {
  formatMonthLabel,
  getDaysInMonth,
  getLocalDateKey,
  getMonthKey,
  shiftMonthKey,
} from '../data/treasuryCalculations';
import type { CalendarEvent, HabitItem, TaskItem } from '../types/models';
import { AlmanacMonthArtwork } from '../components/almanac/AlmanacMonthArtwork';
import { RealmAtmosphereArt } from '../components/celestial/CelestialArt';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FieldLabel, Input, Select, Textarea } from '../components/ui/FormFields';
import { Modal } from '../components/ui/Modal';
import { Tabs, type TabItem } from '../components/ui/Tabs';

type AlmanacTab = 'calendar' | 'tasks' | 'habits';
type CalendarViewMode = 'month' | 'week' | 'day' | 'agenda';
type TaskScope = 'today' | 'week' | 'month' | 'all';

const TABS: TabItem<AlmanacTab>[] = [
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="h-3.5 w-3.5" /> },
  { id: 'tasks', label: 'Tasks', icon: <ListTodo className="h-3.5 w-3.5" /> },
  { id: 'habits', label: 'Habits', icon: <Repeat className="h-3.5 w-3.5" /> },
];

const EVENT_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Powder Blue', hex: '#B8D4E8' },
  { label: 'Cosmic Lavender', hex: '#9B86CF' },
  { label: 'Soft Blush', hex: '#D4A5B5' },
  { label: 'Antique Gold', hex: '#E2C887' },
  { label: 'Botanical Mint', hex: '#88C0A8' },
];

export function AlmanacPage() {
  const { refreshProfile } = useApp();
  const { showToast } = useToast();
  const todayKey = getLocalDateKey();

  const [activeTab, setActiveTab] = useState<AlmanacTab>('calendar');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDateKey, setAnchorDateKey] = useState(todayKey);
  const [monthKey, setMonthKey] = useState(() => getMonthKey(todayKey));
  const [searchQuery, setSearchQuery] = useState('');

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);

  // Event Quick Add + Full Edit Modal
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState(todayKey);
  const [evtTime, setEvtTime] = useState('10:00');
  const [evtCategory, setEvtCategory] = useState<CalendarEvent['category']>('event');
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Tasks State
  const [taskScope, setTaskScope] = useState<TaskScope>('all');
  const [taskSearch, setTaskSearch] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDue, setTaskDue] = useState(todayKey);
  const [taskPrio, setTaskPrio] = useState<TaskItem['priority']>('medium');
  const [taskCategory, setTaskCategory] = useState('Personal');
  const [taskRecurrence, setTaskRecurrence] = useState<TaskItem['recurrence']>('none');
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  // Habits State
  const [habitTitle, setHabitTitle] = useState('');
  const [habitFreq, setHabitFreq] = useState<HabitItem['frequency']>('daily');
  const [habitNotes, setHabitNotes] = useState('');

  const loadAll = useCallback(async () => {
    const [ev, ts, hb] = await Promise.all([
      almanacRepository.listEvents(),
      almanacRepository.listTasks(),
      almanacRepository.listHabits(),
    ]);
    setEvents(ev);
    setTasks(ts);
    setHabits(hb);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const monthCells = useMemo(() => {
    const [y, m] = monthKey.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1).getDay();
    const totalDays = getDaysInMonth(monthKey);
    const cells: Array<{ dateKey: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDay; i += 1) cells.push({ dateKey: null, day: null });
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({ dateKey: `${monthKey}-${String(d).padStart(2, '0')}`, day: d });
    }
    return cells;
  }, [monthKey]);

  const weekDateKeys = useMemo(() => {
    const { year, monthIndex0, day } = parseDateKeyParts(anchorDateKey);
    const dt = new Date(year, monthIndex0, day);
    const sundayOffset = -dt.getDay();
    return Array.from({ length: 7 }).map((_, i) => stepDateKey(anchorDateKey, sundayOffset + i));
  }, [anchorDateKey]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter(
      (e) =>
        !q ||
        `${e.title} ${e.category} ${e.description}`.toLowerCase().includes(q)
    );
  }, [events, searchQuery]);

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    const weekEnd = stepDateKey(todayKey, 6);
    const curMonth = getMonthKey(todayKey);
    return tasks.filter((t) => {
      if (taskScope === 'today' && t.dueDate !== todayKey) return false;
      if (taskScope === 'week' && (!t.dueDate || t.dueDate < todayKey || t.dueDate > weekEnd)) {
        return false;
      }
      if (taskScope === 'month' && (!t.dueDate || !t.dueDate.startsWith(curMonth))) return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${t.category} ${t.priority}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, taskScope, taskSearch, todayKey]);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => stepDateKey(todayKey, idx - 6));
  }, [todayKey]);

  const last30DaysSet = useMemo(() => {
    const s = new Set<string>();
    for (let i = 0; i < 30; i += 1) {
      s.add(stepDateKey(todayKey, -i));
    }
    return s;
  }, [todayKey]);

  const activeMonthIdx = Number(monthKey.split('-')[1] || 1) - 1;

  const stepCalendarNav = (dir: -1 | 1) => {
    if (viewMode === 'month' || viewMode === 'agenda') {
      const nextMonth = shiftMonthKey(monthKey, dir);
      setMonthKey(nextMonth);
      setAnchorDateKey(`${nextMonth}-01`);
    } else if (viewMode === 'week') {
      const next = stepDateKey(anchorDateKey, dir * 7);
      setAnchorDateKey(next);
      setMonthKey(getMonthKey(next));
    } else {
      const next = stepDateKey(anchorDateKey, dir);
      setAnchorDateKey(next);
      setMonthKey(getMonthKey(next));
    }
  };

  const jumpToday = () => {
    setAnchorDateKey(todayKey);
    setMonthKey(getMonthKey(todayKey));
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Celestial Illustrated Almanac Header */}
      <div
        className="watercolor-wash-hero watercolor-paper stardust-overlay rounded-2xl border p-6 sm:p-7"
        style={{ borderColor: 'var(--border-brass)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="starlight">Celestial Planner & Timekeeper</Badge>
            <h2 className="font-heading mt-1.5 text-2xl font-semibold sm:text-3xl">The Almanac</h2>
            <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              An illustrated celestial calendar across Month, Week, Day, and Agenda views with drag-and-drop rescheduling, daily/weekly/monthly tasks, and gentle habit rhythms.
            </p>
          </div>
          <RealmAtmosphereArt kind="almanac" className="hidden sm:block" />
        </div>
      </div>

      <Tabs items={TABS} active={activeTab} onChange={setActiveTab} />

      {/* CALENDAR TAB */}
      {activeTab === 'calendar' && (
        <div className="space-y-5">
          {/* Quick Add Event Bar */}
          <Card variant="midnight" padding="md">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!evtTitle.trim()) return;
                await almanacRepository.addEvent({
                  title: evtTitle.trim(),
                  description: '',
                  startAt: `${evtDate}T${evtTime}`,
                  endAt: `${evtDate}T${evtTime}`,
                  allDay: false,
                  category: evtCategory,
                  color:
                    evtCategory === 'exam' || evtCategory === 'workout'
                      ? '#D4A5B5'
                      : evtCategory === 'deadline'
                        ? '#E2C887'
                        : '#B8D4E8',
                  recurrence: 'none',
                });
                setEvtTitle('');
                await loadAll();
                showToast('Calendar event added.', 'success');
              }}
              className="grid gap-2.5 sm:grid-cols-6"
            >
              <Input
                placeholder="New event title..."
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                required
                className="sm:col-span-2"
              />
              <Input type="date" value={evtDate} onChange={(e) => setEvtDate(e.target.value)} required />
              <Input type="time" value={evtTime} onChange={(e) => setEvtTime(e.target.value)} aria-label="Event time" />
              <Select value={evtCategory} onChange={(e) => setEvtCategory(e.target.value as CalendarEvent['category'])}>
                <option value="event">Event</option>
                <option value="exam">Exam</option>
                <option value="deadline">Deadline</option>
                <option value="workout">Workout</option>
                <option value="milestone">Milestone</option>
                <option value="birthday">Birthday</option>
                <option value="personal">Personal</option>
              </Select>
              <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>
                Add Event
              </Button>
            </form>
          </Card>

          {/* Storybook Celestial Calendar Frame */}
          <Card variant="celestial" ornate padding="lg" className="watercolor-paper space-y-4">
            {/* Botanical & Moon Illustrated Month Header */}
            <div
              className="watercolor-wash-card stardust-overlay relative overflow-hidden rounded-xl border p-4"
              style={{ borderColor: 'var(--border-brass)' }}
            >
              <div className="mb-3">
                <AlmanacMonthArtwork monthIndex0={activeMonthIdx} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepCalendarNav(-1)}
                    className="cursor-pointer rounded-lg p-1.5 hover:bg-white/10"
                    aria-label="Previous period"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="text-center sm:text-left">
                    <h3 className="font-heading text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                      {viewMode === 'day'
                        ? formatHumanDate(anchorDateKey)
                        : `${MONTH_NAMES[activeMonthIdx] ?? formatMonthLabel(monthKey)} ${monthKey.slice(0, 4)}`}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => stepCalendarNav(1)}
                    className="cursor-pointer rounded-lg p-1.5 hover:bg-white/10"
                    aria-label="Next period"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <Button size="sm" variant="secondary" onClick={jumpToday}>
                    Today
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 opacity-50" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search events..."
                      className="w-40 py-1.5 pl-8 text-xs"
                    />
                  </div>
                  {(
                    [
                      { id: 'month', label: 'Month' },
                      { id: 'week', label: 'Week' },
                      { id: 'day', label: 'Day' },
                      { id: 'agenda', label: 'Agenda' },
                    ] as Array<{ id: CalendarViewMode; label: string }>
                  ).map((vm) => (
                    <Button
                      key={vm.id}
                      size="sm"
                      variant={viewMode === vm.id ? 'primary' : 'secondary'}
                      onClick={() => setViewMode(vm.id)}
                    >
                      {vm.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {/* MONTH VIEW + INTEGRATED SELECTED-DAY PLANNER */}
            {viewMode === 'month' && (() => {
              const selEvents = filteredEvents.filter((e) => e.startAt.slice(0, 10) === anchorDateKey);
              const selTasks = tasks.filter((t) => t.dueDate === anchorDateKey);
              const selHabits = habits.filter((h) => !h.paused);
              return (
                <div className="grid gap-4 lg:grid-cols-[1fr_290px]">
                  <div className="grid grid-cols-7 gap-1.5 text-xs">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="pb-1 text-center font-semibold" style={{ color: 'var(--text-muted)' }}>
                        {d}
                      </div>
                    ))}
                    {monthCells.map((cell, idx) => {
                      const dayEvents = cell.dateKey
                        ? filteredEvents.filter((e) => e.startAt.slice(0, 10) === cell.dateKey)
                        : [];
                      const dayTasksCount = cell.dateKey
                        ? tasks.filter((t) => t.dueDate === cell.dateKey && !t.completed).length
                        : 0;
                      const isToday = cell.dateKey === todayKey;
                      const isSelected = cell.dateKey === anchorDateKey;
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            if (cell.dateKey) {
                              setAnchorDateKey(cell.dateKey);
                              setEvtDate(cell.dateKey);
                              setTaskDue(cell.dateKey);
                            }
                          }}
                          onDragOver={(e) => {
                            if (cell.dateKey) e.preventDefault();
                          }}
                          onDrop={async (e) => {
                            if (!cell.dateKey) return;
                            const id = e.dataTransfer.getData('text/plain');
                            if (id) {
                              await almanacRepository.moveEventToDate(id, cell.dateKey);
                              await loadAll();
                              showToast(`Rescheduled to ${cell.dateKey}.`, 'info');
                            }
                          }}
                          className={`min-h-[82px] rounded-xl p-1.5 transition-colors ${cell.dateKey ? 'cursor-pointer hover:brightness-105' : ''}`}
                          style={{
                            background: isSelected
                              ? 'var(--surface-tint)'
                              : cell.dateKey
                                ? 'var(--bg-input)'
                                : 'transparent',
                            border: isToday
                              ? '1.5px solid var(--accent-primary)'
                              : isSelected
                                ? '1.5px solid var(--accent-arcane)'
                                : '1px solid var(--border-subtle)',
                          }}
                        >
                          {cell.day && (
                            <>
                              <div className="mb-1 flex items-center justify-between px-0.5 text-[11px] font-semibold">
                                <span
                                  className={isToday ? 'inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold' : ''}
                                  style={
                                    isToday
                                      ? { background: 'var(--accent-primary)', color: 'var(--text-on-accent)' }
                                      : { color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)' }
                                  }
                                >
                                  {cell.day}
                                </span>
                                <span className="flex items-center gap-0.5">
                                  {dayTasksCount > 0 && (
                                    <span
                                      className="rounded-full px-1 text-[9px] font-bold"
                                      style={{ background: 'var(--surface-arcane-soft)', color: 'var(--accent-arcane)' }}
                                      title={`${dayTasksCount} open tasks`}
                                    >
                                      {dayTasksCount}t
                                    </span>
                                  )}
                                  {isToday && (
                                    <Sparkles className="h-2.5 w-2.5" style={{ color: 'var(--accent-primary)' }} />
                                  )}
                                </span>
                              </div>
                              <div className="space-y-1">
                                {dayEvents.map((ev) => (
                                  <div
                                    key={ev.id}
                                    draggable
                                    onDragStart={(e) => e.dataTransfer.setData('text/plain', ev.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex items-center justify-between gap-1 truncate rounded px-1.5 py-0.5 text-[10px] font-medium cursor-grab"
                                    style={{
                                      background: `${ev.color || 'var(--accent-arcane)'}28`,
                                      borderLeft: `2px solid ${ev.color || 'var(--accent-arcane)'}`,
                                      color: 'var(--text-primary)',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setEditingEvent(ev)}
                                      className="min-w-0 flex-1 cursor-pointer truncate text-left hover:underline"
                                    >
                                      {ev.title}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await almanacRepository.deleteEvent(ev.id);
                                        await loadAll();
                                      }}
                                      className="cursor-pointer opacity-70 hover:opacity-100"
                                      aria-label={`Delete ${ev.title}`}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Integrated Selected-Day Inspector Panel (Events, Tasks & Habits) */}
                  <aside
                    aria-label={`Selected day ${anchorDateKey}`}
                    className="watercolor-wash-card flex flex-col justify-between gap-3 rounded-xl border p-3.5"
                    style={{ borderColor: 'var(--border-brass)' }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2 border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
                        <div>
                          <div className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--accent-primary)' }}>
                            Selected Day
                          </div>
                          <h4 className="font-heading text-base font-bold">{formatHumanDate(anchorDateKey)}</h4>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => setViewMode('day')}>
                          Full Day
                        </Button>
                      </div>

                      {/* Day Events */}
                      <div>
                        <div className="mb-1 text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                          Events ({selEvents.length})
                        </div>
                        {selEvents.length === 0 ? (
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            No events scheduled.
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {selEvents.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => setEditingEvent(ev)}
                                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:brightness-110"
                                style={{
                                  background: 'var(--bg-input)',
                                  borderLeft: `3px solid ${ev.color || 'var(--accent-primary)'}`,
                                }}
                              >
                                <span className="truncate font-medium">{ev.title}</span>
                                <span className="shrink-0 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                  {ev.startAt.slice(11, 16) || 'All day'}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Day Tasks */}
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                            Tasks ({selTasks.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab('tasks')}
                            className="cursor-pointer text-[10px] font-semibold hover:underline"
                            style={{ color: 'var(--accent-primary)' }}
                          >
                            + New Task
                          </button>
                        </div>
                        {selTasks.length === 0 ? (
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            No tasks due on this date.
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {selTasks.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={async () => {
                                  const res = await almanacRepository.toggleTaskComplete(t.id);
                                  await loadAll();
                                  await refreshProfile();
                                  if (res.xpAwarded) showToast('Task completed (+15 XP).', 'success');
                                }}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs"
                                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                              >
                                {t.completed ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                                ) : (
                                  <Circle className="h-3.5 w-3.5 shrink-0 opacity-55" />
                                )}
                                <span className={`truncate ${t.completed ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Day Habits */}
                      <div>
                        <div className="mb-1 text-[10px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                          Habits ({selHabits.length})
                        </div>
                        {selHabits.length === 0 ? (
                          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            No active habits yet.
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {selHabits.slice(0, 6).map((h) => {
                              const checked = h.completedDates.includes(anchorDateKey);
                              return (
                                <button
                                  key={h.id}
                                  type="button"
                                  onClick={async () => {
                                    const res = await almanacRepository.toggleHabitDate(h.id, anchorDateKey);
                                    await loadAll();
                                    await refreshProfile();
                                    if (res.xpAwarded) showToast('Habit checked (+10 XP).', 'success');
                                  }}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs"
                                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                                >
                                  {checked ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                                  ) : (
                                    <Circle className="h-3.5 w-3.5 shrink-0 opacity-55" />
                                  )}
                                  <span className="truncate">{h.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </aside>
                </div>
              );
            })()}

            {/* WEEK VIEW */}
            {viewMode === 'week' && (
              <div className="grid gap-2.5 sm:grid-cols-7">
                {weekDateKeys.map((dk) => {
                  const dayEvents = filteredEvents.filter((e) => e.startAt.slice(0, 10) === dk);
                  const isToday = dk === todayKey;
                  const { day } = parseDateKeyParts(dk);
                  const weekday = new Date(dk + 'T12:00:00').toLocaleDateString('en-US', {
                    weekday: 'short',
                  });
                  return (
                    <div
                      key={dk}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={async (e) => {
                        const id = e.dataTransfer.getData('text/plain');
                        if (id) {
                          await almanacRepository.moveEventToDate(id, dk);
                          await loadAll();
                          showToast(`Rescheduled to ${dk}.`, 'info');
                        }
                      }}
                      className="min-h-[160px] rounded-xl p-2.5"
                      style={{
                        background: 'var(--bg-input)',
                        border: isToday
                          ? '1.5px solid var(--accent-primary)'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between border-b pb-1.5 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                        <span className="font-semibold">{weekday}</span>
                        <span style={{ color: isToday ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                          {day}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {dayEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', ev.id)}
                            onClick={() => setEditingEvent(ev)}
                            className="w-full cursor-pointer rounded-lg p-1.5 text-left text-[11px]"
                            style={{
                              background: `${ev.color || '#B8D4E8'}24`,
                              borderLeft: `2px solid ${ev.color || '#B8D4E8'}`,
                            }}
                          >
                            <div className="truncate font-semibold">{ev.title}</div>
                            <div className="text-[10px] opacity-75">
                              {ev.startAt.slice(11, 16) || 'All day'} · {ev.category}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* DAY VIEW */}
            {viewMode === 'day' && (
              <div className="space-y-2.5">
                {filteredEvents.filter((e) => e.startAt.slice(0, 10) === anchorDateKey).length === 0 ? (
                  <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    Nothing scheduled for {formatHumanDate(anchorDateKey)}. Add an event above or rest peacefully.
                  </p>
                ) : (
                  filteredEvents
                    .filter((e) => e.startAt.slice(0, 10) === anchorDateKey)
                    .map((ev) => (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-sm"
                        style={{
                          background: 'var(--bg-input)',
                          borderLeft: `3px solid ${ev.color || '#B8D4E8'}`,
                        }}
                      >
                        <div>
                          <div className="font-semibold">{ev.title}</div>
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {ev.startAt.slice(11, 16) || 'All day'}
                            {ev.description ? ` · ${ev.description}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge>{ev.category}</Badge>
                          <Button size="sm" variant="secondary" icon={<Pencil className="h-3 w-3" />} onClick={() => setEditingEvent(ev)}>
                            Edit
                          </Button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}

            {/* AGENDA VIEW */}
            {viewMode === 'agenda' && (
              <div className="space-y-2">
                {filteredEvents.length === 0 ? (
                  <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    No events recorded yet.
                  </p>
                ) : (
                  filteredEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm"
                      style={{
                        background: 'var(--bg-input)',
                        borderLeft: `3px solid ${ev.color || '#B8D4E8'}`,
                      }}
                    >
                      <div>
                        <span className="font-medium">{ev.title}</span>
                        <span className="ml-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                          {ev.startAt.replace('T', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge>{ev.category}</Badge>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(ev)}
                          aria-label={`Edit ${ev.title}`}
                          className="cursor-pointer rounded p-1 hover:bg-white/10"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await almanacRepository.deleteEvent(ev.id);
                            await loadAll();
                          }}
                          className="cursor-pointer rounded p-1 hover:bg-white/10"
                          style={{ color: 'var(--accent-blush)' }}
                          aria-label={`Delete ${ev.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TASKS TAB */}
      {activeTab === 'tasks' && (
        <div className="space-y-5">
          <Card variant="midnight" padding="md">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!taskTitle.trim()) return;
                await almanacRepository.addTask({
                  title: taskTitle.trim(),
                  description: taskDesc.trim(),
                  dueDate: taskDue,
                  priority: taskPrio,
                  category: taskCategory.trim() || 'Personal',
                  recurrence: taskRecurrence,
                  notes: '',
                });
                setTaskTitle('');
                setTaskDesc('');
                await loadAll();
                showToast('Task added.', 'success');
              }}
              className="space-y-2.5"
            >
              <div className="grid gap-2.5 sm:grid-cols-5">
                <Input
                  placeholder="New task title..."
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                  className="sm:col-span-2"
                />
                <Input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
                <Select value={taskPrio} onChange={(e) => setTaskPrio(e.target.value as TaskItem['priority'])}>
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </Select>
                <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>
                  Add Task
                </Button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input
                  placeholder="Optional description..."
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                />
                <Input
                  placeholder="Category (e.g. Study, Life)"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                />
                <Select
                  value={taskRecurrence}
                  onChange={(e) => setTaskRecurrence(e.target.value as TaskItem['recurrence'])}
                >
                  <option value="none">One-time</option>
                  <option value="daily">Daily recurrence</option>
                  <option value="weekly">Weekly recurrence</option>
                  <option value="monthly">Monthly recurrence</option>
                </Select>
              </div>
            </form>
          </Card>

          <Card variant="midnight" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'today', label: 'Daily (Today)' },
                    { id: 'week', label: 'Weekly' },
                    { id: 'month', label: 'Monthly' },
                    { id: 'all', label: 'All Tasks' },
                  ] as Array<{ id: TaskScope; label: string }>
                ).map((sc) => (
                  <Button
                    key={sc.id}
                    size="sm"
                    variant={taskScope === sc.id ? 'primary' : 'secondary'}
                    onClick={() => setTaskScope(sc.id)}
                  >
                    {sc.label}
                  </Button>
                ))}
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 opacity-55" />
                <Input
                  placeholder="Search tasks..."
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  className="pl-8 text-xs"
                />
              </div>
            </div>

            {filteredTasks.length === 0 ? (
              <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No matching tasks in this view.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await almanacRepository.toggleTaskComplete(task.id);
                        await loadAll();
                        await refreshProfile();
                        if (res.xpAwarded) showToast('Task completed (+15 XP).', 'success');
                      }}
                      className="flex flex-1 cursor-pointer items-start gap-2.5 text-left text-sm"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 opacity-50" />
                      )}
                      <div>
                        <div className={task.completed ? 'line-through opacity-65' : ''}>{task.title}</div>
                        {task.description && (
                          <div className="text-xs opacity-70">{task.description}</div>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center gap-2 text-xs">
                      {task.dueDate && <span style={{ color: 'var(--text-muted)' }}>{task.dueDate}</span>}
                      <Badge>{task.category}</Badge>
                      <Badge tone={task.priority === 'high' ? 'blush' : 'neutral'}>{task.priority}</Badge>
                      <button
                        type="button"
                        onClick={() => setEditingTask(task)}
                        aria-label={`Edit ${task.title}`}
                        className="cursor-pointer rounded p-1 hover:bg-white/10"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await almanacRepository.deleteTask(task.id);
                          await loadAll();
                        }}
                        className="cursor-pointer rounded p-1 hover:bg-white/10"
                        style={{ color: 'var(--accent-blush)' }}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* HABITS TAB */}
      {activeTab === 'habits' && (
        <div className="space-y-5">
          <Card variant="midnight" padding="md">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!habitTitle.trim()) return;
                await almanacRepository.addHabit({
                  title: habitTitle.trim(),
                  frequency: habitFreq,
                  customDays: [],
                  paused: false,
                  notes: habitNotes.trim(),
                });
                setHabitTitle('');
                setHabitNotes('');
                await loadAll();
                showToast('Habit added.', 'success');
              }}
              className="flex flex-wrap gap-2.5"
            >
              <Input
                placeholder="Gentle habit (e.g. Evening stretch)"
                value={habitTitle}
                onChange={(e) => setHabitTitle(e.target.value)}
                required
                className="min-w-[200px] flex-1"
              />
              <Input
                placeholder="Optional note or cue"
                value={habitNotes}
                onChange={(e) => setHabitNotes(e.target.value)}
                className="w-48"
              />
              <Select
                value={habitFreq}
                onChange={(e) => setHabitFreq(e.target.value as HabitItem['frequency'])}
                className="w-36"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom">Custom</option>
              </Select>
              <Button type="submit" variant="primary">Add Habit</Button>
            </form>
          </Card>

          <Card variant="midnight" padding="lg" className="space-y-3">
            {habits.length === 0 ? (
              <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No habits created yet.
              </p>
            ) : (
              habits.map((h) => {
                const count7 = last7Days.filter((dk) => h.completedDates.includes(dk)).length;
                const count30 = h.completedDates.filter((dk) => last30DaysSet.has(dk)).length;
                const pct30 = Math.round((count30 / 30) * 100);
                return (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5"
                    style={{ background: 'var(--bg-input)', opacity: h.paused ? 0.65 : 1 }}
                  >
                    <div>
                      <div className="font-medium text-sm">{h.title}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {h.frequency} · {h.paused ? 'Paused' : `${count7}/7 this week · ${pct30}% over 30 days`}
                        {h.notes ? ` · ${h.notes}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {last7Days.map((dk) => {
                        const checked = h.completedDates.includes(dk);
                        return (
                          <button
                            key={dk}
                            type="button"
                            title={dk}
                            onClick={async () => {
                              const res = await almanacRepository.toggleHabitDate(h.id, dk);
                              await loadAll();
                              await refreshProfile();
                              if (res.xpAwarded) showToast('Habit checked (+10 XP).', 'success');
                            }}
                            className="h-7 w-7 cursor-pointer rounded-md text-[10px] font-bold"
                            style={{
                              background: checked ? 'var(--accent-primary)' : 'var(--bg-surface)',
                              color: checked ? 'var(--text-on-accent)' : 'var(--text-muted)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            {dk.slice(8)}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={async () => {
                          await almanacRepository.toggleHabitPaused(h.id);
                          await loadAll();
                        }}
                        className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                        title={h.paused ? 'Resume' : 'Pause'}
                      >
                        {h.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await almanacRepository.deleteHabit(h.id);
                          await loadAll();
                        }}
                        className="cursor-pointer rounded p-1.5 hover:bg-white/10"
                        style={{ color: 'var(--accent-blush)' }}
                        aria-label={`Delete ${h.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </Card>
        </div>
      )}

      {/* Edit / Reschedule Calendar Event Modal (Accessible alternative to drag & drop) */}
      {editingEvent && (
        <Modal
          open
          onClose={() => setEditingEvent(null)}
          title="Edit Almanac Event"
          maxWidthClass="max-w-lg"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await almanacRepository.updateEvent(editingEvent.id, editingEvent);
              setEditingEvent(null);
              await loadAll();
              showToast('Event updated.', 'success');
            }}
            className="space-y-3"
          >
            <div>
              <FieldLabel htmlFor="ee-title">Event Title</FieldLabel>
              <Input
                id="ee-title"
                value={editingEvent.title}
                onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="ee-date">Date (Reschedule)</FieldLabel>
                <Input
                  id="ee-date"
                  type="date"
                  value={editingEvent.startAt.slice(0, 10)}
                  onChange={(e) => {
                    const tSuffix = editingEvent.startAt.slice(10) || 'T10:00';
                    setEditingEvent({
                      ...editingEvent,
                      startAt: `${e.target.value}${tSuffix}`,
                      endAt: `${e.target.value}${tSuffix}`,
                    });
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="ee-time">Time</FieldLabel>
                <Input
                  id="ee-time"
                  type="time"
                  value={editingEvent.startAt.slice(11, 16) || '10:00'}
                  onChange={(e) => {
                    const dPrefix = editingEvent.startAt.slice(0, 10);
                    setEditingEvent({
                      ...editingEvent,
                      startAt: `${dPrefix}T${e.target.value}`,
                      endAt: `${dPrefix}T${e.target.value}`,
                    });
                  }}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="ee-cat">Category</FieldLabel>
                <Select
                  id="ee-cat"
                  value={editingEvent.category}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      category: e.target.value as CalendarEvent['category'],
                    })
                  }
                >
                  <option value="event">Event</option>
                  <option value="exam">Exam</option>
                  <option value="deadline">Deadline</option>
                  <option value="workout">Workout</option>
                  <option value="milestone">Milestone</option>
                  <option value="birthday">Birthday</option>
                  <option value="personal">Personal</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="ee-rec">Recurrence</FieldLabel>
                <Select
                  id="ee-rec"
                  value={editingEvent.recurrence}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      recurrence: e.target.value as CalendarEvent['recurrence'],
                    })
                  }
                >
                  <option value="none">None</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </Select>
              </div>
            </div>
            <div>
              <FieldLabel>Colour Accent</FieldLabel>
              <div className="flex gap-2">
                {EVENT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    onClick={() => setEditingEvent({ ...editingEvent, color: c.hex })}
                    className="h-6 w-6 cursor-pointer rounded-full border-2"
                    style={{
                      background: c.hex,
                      borderColor: editingEvent.color === c.hex ? '#FFFFFF' : 'transparent',
                    }}
                  />
                ))}
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="ee-desc">Notes</FieldLabel>
              <Textarea
                id="ee-desc"
                rows={2}
                value={editingEvent.description}
                onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
              />
            </div>
            <div className="flex justify-between pt-2">
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={async () => {
                  await almanacRepository.deleteEvent(editingEvent.id);
                  setEditingEvent(null);
                  await loadAll();
                  showToast('Event deleted.', 'info');
                }}
              >
                Delete
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setEditingEvent(null)}>Cancel</Button>
                <Button type="submit" variant="primary">Save Event</Button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <Modal open onClose={() => setEditingTask(null)} title="Edit Task" maxWidthClass="max-w-md">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await almanacRepository.updateTask(editingTask.id, editingTask);
              setEditingTask(null);
              await loadAll();
              showToast('Task updated.', 'success');
            }}
            className="space-y-3"
          >
            <div>
              <FieldLabel htmlFor="et-title">Task Title</FieldLabel>
              <Input
                id="et-title"
                value={editingTask.title}
                onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="et-due">Due Date</FieldLabel>
                <Input
                  id="et-due"
                  type="date"
                  value={editingTask.dueDate ?? ''}
                  onChange={(e) => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                />
              </div>
              <div>
                <FieldLabel htmlFor="et-prio">Priority</FieldLabel>
                <Select
                  id="et-prio"
                  value={editingTask.priority}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      priority: e.target.value as TaskItem['priority'],
                    })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </Select>
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="et-desc">Description</FieldLabel>
              <Textarea
                id="et-desc"
                rows={2}
                value={editingTask.description}
                onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditingTask(null)}>Cancel</Button>
              <Button type="submit" variant="primary">Save Task</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
