import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCheck,
  Clock,
  Coins,
  Droplets,
  Feather,
  GraduationCap,
  HeartPulse,
  Palette,
  Search,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Input, Select } from '../ui/FormFields';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { REALMS } from '../../config/realms';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { db } from '../../data/db';
import { almanacRepository } from '../../data/repositories/almanacRepository';
import { hydrationRepository } from '../../data/repositories/hydrationRepository';
import { treasuryRepository } from '../../data/repositories/treasuryRepository';
import { createId } from '../../data/seed';
import { DEFAULT_EXPENSE_CATEGORIES, getLocalDateKey } from '../../data/treasuryCalculations';

const SETTINGS_SECTIONS = [
  { label: 'Profile & Character Identity', tab: 'profile', keywords: 'name avatar title bio goals' },
  { label: 'Appearance & Custom Themes', tab: 'appearance', keywords: 'theme color font motion opening' },
  { label: 'University Schedule & Curfew', tab: 'schedule', keywords: 'curfew 7pm university work equipment rest days' },
  { label: 'Units, Hydration & Currency (INR)', tab: 'units', keywords: 'kg lb cm ml oz currency inr allowance goal' },
  { label: 'Notifications, Quiet Hours & Black Cat', tab: 'notifications', keywords: 'reminders cat familiar quiet hours' },
  { label: 'Privacy, Journal Lock & Backups', tab: 'privacy', keywords: 'lock pin export import backup reset' },
];

interface SearchableItem {
  label: string;
  subtitle: string;
  route: string;
}

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [liveItems, setLiveItems] = useState<SearchableItem[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all([
      db.journalBooks.toArray(),
      db.journalEntries.toArray(),
      db.tasks.toArray(),
      db.calendarEvents.toArray(),
      db.habits.toArray(),
      db.quests.toArray(),
      db.workoutPlans.toArray(),
      db.readingBooks.toArray(),
      db.studySubjects.toArray(),
      db.projects.toArray(),
      db.financeTransactions.toArray(),
    ])
      .then(([jBooks, jEntries, tasks, events, habits, quests, plans, rBooks, subjects, projects, txs]) => {
        if (!active) return;
        const collected: SearchableItem[] = [
          ...jBooks.map((b) => ({ label: b.title, subtitle: 'Scriptorium Book', route: '/scriptorium' })),
          ...jEntries.map((e) => ({ label: `${e.title} (${e.entryDate})`, subtitle: 'Journal Entry', route: '/scriptorium' })),
          ...tasks.map((t) => ({ label: t.title, subtitle: 'Almanac Task', route: '/almanac' })),
          ...events.map((ev) => ({ label: ev.title, subtitle: `Event · ${ev.startAt.slice(0, 10)}`, route: '/almanac' })),
          ...habits.map((h) => ({ label: h.title, subtitle: 'Habit', route: '/almanac' })),
          ...quests.map((q) => ({ label: q.title, subtitle: 'Guild Quest', route: '/guild' })),
          ...plans.map((p) => ({ label: p.name, subtitle: `Workout Plan · ${p.focus}`, route: '/sanctuary' })),
          ...rBooks.map((b) => ({ label: b.title, subtitle: `Athenaeum · ${b.author}`, route: '/athenaeum' })),
          ...subjects.map((s) => ({ label: s.name, subtitle: 'Academy Subject', route: '/academy' })),
          ...projects.map((p) => ({ label: p.title, subtitle: 'Academy Project', route: '/academy' })),
          ...txs.slice(0, 40).map((t) => ({ label: `${t.description ?? t.title}`, subtitle: `Treasury · ${t.category}`, route: '/treasury' })),
        ];
        setLiveItems(collected);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  const normalized = query.trim().toLowerCase();

  const matchedRealms = useMemo(() => {
    if (!normalized) return REALMS;
    return REALMS.filter(
      (r) =>
        r.name.toLowerCase().includes(normalized) ||
        r.practicalLabel.toLowerCase().includes(normalized) ||
        r.description.toLowerCase().includes(normalized)
    );
  }, [normalized]);

  const matchedRecords = useMemo(() => {
    if (!normalized) return [];
    return liveItems
      .filter(
        (i) =>
          i.label.toLowerCase().includes(normalized) ||
          i.subtitle.toLowerCase().includes(normalized)
      )
      .slice(0, 10);
  }, [liveItems, normalized]);

  const matchedSettings = useMemo(() => {
    if (!normalized) return SETTINGS_SECTIONS;
    return SETTINGS_SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(normalized) ||
        s.keywords.toLowerCase().includes(normalized)
    );
  }, [normalized]);

  const go = (to: string) => {
    setQuery('');
    onClose();
    navigate(to);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search Oraculum"
      subtitle="Universal search across books, journal pages, tasks, events, workouts, quests, transactions, and settings"
      maxWidthClass="max-w-xl"
    >
      <div className="relative mb-4">
        <Search
          className="pointer-events-none absolute top-2.5 left-3 h-4 w-4"
          style={{ color: 'var(--text-muted)' }}
        />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search anything across Oraculum..."
          className="pl-9"
        />
      </div>

      <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
        {matchedRecords.length > 0 && (
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              Matching Records
            </p>
            <div className="space-y-1.5">
              {matchedRecords.map((item, idx) => (
                <button
                  key={`${item.route}-${idx}`}
                  type="button"
                  onClick={() => go(item.route)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/5"
                  style={{ border: '1px solid var(--border-brass)' }}
                >
                  <span className="truncate font-medium">{item.label}</span>
                  <Badge>{item.subtitle}</Badge>
                </button>
              ))}
            </div>
          </div>
        )}

        {matchedRealms.length > 0 && (
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              Realms
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {matchedRealms.map((realm) => {
                const Icon = realm.icon;
                return (
                  <button
                    key={realm.id}
                    type="button"
                    onClick={() => go(realm.route)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg p-2.5 text-left transition-colors hover:bg-white/5"
                    style={{ border: '1px solid var(--border-subtle)' }}
                  >
                    <Icon className="h-4 w-4 shrink-0" style={{ color: realm.accentColor }} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{realm.name}</div>
                      <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                        {realm.practicalLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {matchedSettings.length > 0 && (
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              Settings & Controls
            </p>
            <div className="space-y-1.5">
              {matchedSettings.map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => go(`/settings?tab=${item.tab}`)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-white/5"
                  style={{ border: '1px solid var(--border-subtle)' }}
                >
                  <span className="flex items-center gap-2">
                    <SettingsIcon className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                    {item.label}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Open
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {matchedRealms.length === 0 && matchedSettings.length === 0 && matchedRecords.length === 0 && (
          <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Nothing in Oraculum matches “{query}”.
          </p>
        )}
      </div>
    </Modal>
  );
}

export function QuickAddModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, updateSettings, refreshProfile } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const todayKey = getLocalDateKey();
  const currency = settings?.units.currency ?? 'INR';

  const [quickMode, setQuickMode] = useState<'task' | 'expense' | 'intention' | 'links'>('task');
  const [taskTitle, setTaskTitle] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expCat, setExpCat] = useState<string>(DEFAULT_EXPENSE_CATEGORIES[0]);
  const [intentionText, setIntentionText] = useState('');

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  const actions = [
    { label: 'Write Monthly Journal', sub: 'The Scriptorium', to: '/scriptorium', icon: Feather, color: 'var(--accent-primary)' },
    { label: 'Browse Book Shelves', sub: 'The Athenaeum', to: '/athenaeum', icon: BookOpen, color: 'var(--text-secondary)' },
    { label: 'Log Workout or Sleep', sub: 'The Sanctuary', to: '/sanctuary', icon: HeartPulse, color: 'var(--accent-blush)' },
    { label: 'Start Study Timer', sub: 'The Academy', to: '/academy', icon: GraduationCap, color: 'var(--accent-arcane)' },
    { label: 'Open Full Calendar', sub: 'The Almanac', to: '/almanac', icon: CalendarDays, color: 'var(--text-secondary)' },
    { label: 'Full Treasury Ledger', sub: 'The Treasury', to: '/treasury', icon: Coins, color: 'var(--accent-primary)' },
    { label: 'Post or Roll Quest', sub: 'The Guild', to: '/guild', icon: Shield, color: 'var(--accent-arcane)' },
    { label: 'Customise Theme', sub: 'Settings', to: '/settings?tab=appearance', icon: Palette, color: 'var(--accent-primary)' },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Actions"
      subtitle="Add a record from anywhere without leaving your current screen"
    >
      <div className="space-y-4">
        {/* Instant Water Quick Add */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
          <span className="flex items-center gap-1.5 text-xs font-medium">
            <Droplets className="h-3.5 w-3.5" style={{ color: 'var(--text-secondary)' }} /> Instant Hydration
          </span>
          <div className="flex gap-1.5">
            {[250, 500].map((ml) => (
              <Button
                key={ml}
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await hydrationRepository.addIntake(ml, todayKey);
                  await refreshProfile();
                  showToast(`Logged +${ml} ml water.`, 'success');
                }}
              >
                +{ml} ml
              </Button>
            ))}
          </div>
        </div>

        {/* Inline Creation Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'task', label: 'New Task' },
              { id: 'expense', label: 'Quick Expense' },
              { id: 'intention', label: 'Daily Intention' },
              { id: 'links', label: 'All Realms' },
            ] as const
          ).map((m) => (
            <Button
              key={m.id}
              size="sm"
              variant={quickMode === m.id ? 'primary' : 'secondary'}
              onClick={() => setQuickMode(m.id)}
            >
              {m.label}
            </Button>
          ))}
        </div>

        {quickMode === 'task' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!taskTitle.trim()) return;
              await almanacRepository.addTask({
                title: taskTitle.trim(),
                description: '',
                dueDate: todayKey,
                priority: 'medium',
                category: 'Personal',
                recurrence: 'none',
                notes: '',
              });
              setTaskTitle('');
              onClose();
              showToast('Task added to The Almanac.', 'success');
            }}
            className="space-y-2.5"
          >
            <Input
              placeholder="Task for today..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
              autoFocus
            />
            <Button type="submit" variant="primary" className="w-full">
              Add Today’s Task
            </Button>
          </form>
        )}

        {quickMode === 'expense' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const amt = Number(expAmt);
              if (!Number.isFinite(amt) || amt <= 0 || !expDesc.trim()) return;
              await treasuryRepository.addTransaction({
                type: 'expense',
                amount: amt,
                currency,
                category: expCat,
                description: expDesc.trim(),
                date: todayKey,
              });
              setExpDesc('');
              setExpAmt('');
              onClose();
              showToast(`Expense recorded (${currency} ${amt}).`, 'success');
            }}
            className="space-y-2.5"
          >
            <Input
              placeholder="Expense description..."
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="0.01"
                step="any"
                placeholder={`Amount (${currency})`}
                value={expAmt}
                onChange={(e) => setExpAmt(e.target.value)}
                required
              />
              <Select value={expCat} onChange={(e) => setExpCat(e.target.value)}>
                {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <Button type="submit" variant="primary" className="w-full">
              Record Expense
            </Button>
          </form>
        )}

        {quickMode === 'intention' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!intentionText.trim()) return;
              const prevMap = settings?.dailyIntentionsByDate ?? {};
              const todayList = prevMap[todayKey] ?? [];
              await updateSettings({
                dailyIntentionsByDate: {
                  ...prevMap,
                  [todayKey]: [
                    ...todayList,
                    { id: createId('int'), text: intentionText.trim(), done: false },
                  ],
                },
              });
              setIntentionText('');
              onClose();
              showToast('Added daily intention to The Observatory.', 'success');
            }}
            className="space-y-2.5"
          >
            <Input
              placeholder="Gentle intention for today..."
              value={intentionText}
              onChange={(e) => setIntentionText(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" className="w-full">
              Save Daily Intention
            </Button>
          </form>
        )}

        {quickMode === 'links' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {actions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to + item.label}
                  type="button"
                  onClick={() => go(item.to)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors hover:bg-white/5"
                  style={{ border: '1px solid var(--border-subtle)' }}
                >
                  <Icon className="h-4 w-4 shrink-0" style={{ color: item.color }} />
                  <div>
                    <div className="text-xs font-medium">{item.label}</div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}

export function NotificationsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    notifications,
    markNotificationRead,
    snoozeNotification,
    dismissNotification,
    markAllNotificationsRead,
    clearNotifications,
  } = useApp();
  const navigate = useNavigate();
  const [catFilter, setCatFilter] = useState<string>('ALL');

  const nowIso = new Date().toISOString();
  const visible = useMemo(
    () =>
      notifications.filter(
        (n) =>
          (catFilter === 'ALL' || n.category === catFilter) &&
          (!n.snoozedUntil || n.snoozedUntil <= nowIso)
      ),
    [notifications, catFilter, nowIso]
  );

  const categories = useMemo(
    () => Array.from(new Set(notifications.map((n) => n.category))),
    [notifications]
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Notification Centre"
      subtitle="Stored locally for your browser profile"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {visible.length} active {visible.length === 1 ? 'message' : 'messages'}
        </span>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<CheckCheck className="h-3.5 w-3.5" />}
            onClick={markAllNotificationsRead}
            disabled={notifications.every((n) => n.read)}
          >
            Mark all read
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={clearNotifications}
            disabled={notifications.length === 0}
          >
            Clear
          </Button>
        </div>
      </div>

      {categories.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={catFilter === 'ALL' ? 'primary' : 'secondary'}
            onClick={() => setCatFilter('ALL')}
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={catFilter === cat ? 'primary' : 'secondary'}
              onClick={() => setCatFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div
          className="rounded-xl p-6 text-center text-sm"
          style={{ border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <Bell className="mx-auto mb-2 h-5 w-5 opacity-60" />
          All quiet beneath the midnight sky.
        </div>
      ) : (
        <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {visible.map((item) => (
            <div
              key={item.id}
              className="rounded-xl p-3.5 transition-colors"
              style={{
                background: item.read ? 'transparent' : 'var(--bg-surface-elevated)',
                border: item.read ? '1px solid var(--border-subtle)' : '1px solid var(--border-brass)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{item.title}</span>
                  <Badge>{item.category}</Badge>
                </div>
                {!item.read && <Badge tone="starlight">New</Badge>}
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {item.message}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <span>{new Date(item.createdAt).toLocaleString()}</span>
                <div className="flex items-center gap-2.5">
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className="cursor-pointer underline hover:opacity-80"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => snoozeNotification(item.id, 30)}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-80"
                  >
                    <Clock className="h-3 w-3" /> Snooze 30m
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissNotification(item.id)}
                    aria-label="Dismiss notification"
                    className="inline-flex cursor-pointer items-center gap-0.5 hover:opacity-80"
                    style={{ color: 'var(--accent-blush)' }}
                  >
                    <X className="h-3 w-3" /> Dismiss
                  </button>
                  {item.actionRoute && (
                    <button
                      type="button"
                      onClick={() => {
                        void markNotificationRead(item.id);
                        onClose();
                        navigate(item.actionRoute!);
                      }}
                      className="cursor-pointer font-medium underline"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
