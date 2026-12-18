import React, { useCallback, useEffect, useId, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Droplets,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import {
  hydrationRepository,
  type HydrationDaySummary,
  type HydrationWeekPoint,
} from '../../data/repositories/hydrationRepository';
import { getLocalDateKey } from '../../data/treasuryCalculations';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/FormFields';

const QUICK_AMOUNTS = [150, 250, 350, 500];

export function HydrationWidget({
  onHydrationChange,
}: {
  onHydrationChange?: () => void | Promise<void>;
}) {
  const { settings, updateSettings, refreshProfile } = useApp();
  const { showToast } = useToast();
  const clipId = useId();
  const gradId = useId();

  const [todayKey] = useState(() => getLocalDateKey());
  const [summary, setSummary] = useState<HydrationDaySummary | null>(null);
  const [week, setWeek] = useState<HydrationWeekPoint[]>([]);
  const [month, setMonth] = useState<HydrationWeekPoint[]>([]);
  const [trendRange, setTrendRange] = useState<'7d' | '30d'>('7d');
  const [customMl, setCustomMl] = useState('');
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState('2000');
  const [showHistory, setShowHistory] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await hydrationRepository.getSummaryForDate(todayKey);
    setSummary(res.today);
    setWeek(res.week);
    setMonth(res.month);
  }, [todayKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (amount: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await hydrationRepository.addIntake(amount, todayKey);
      await load();
      await refreshProfile();
      if (onHydrationChange) await onHydrationChange();
      if (res.xpAwarded) {
        showToast('Daily hydration goal reached! +25 XP earned.', 'success');
      } else {
        showToast(`Logged +${amount} ml.`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to log water.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customMl);
    if (!Number.isFinite(val) || val <= 0) {
      showToast('Enter a positive amount in ml.', 'warning');
      return;
    }
    setCustomMl('');
    await handleAdd(val);
  };

  const handleUndo = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const removed = await hydrationRepository.undoLastIntake(todayKey);
      if (!removed) {
        showToast('No entries today to undo.', 'info');
        return;
      }
      await load();
      if (onHydrationChange) await onHydrationChange();
      showToast(`Removed last entry (${removed.amountMl} ml).`, 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTarget = async () => {
    const val = Number(targetDraft);
    if (!Number.isFinite(val) || val < 250) {
      showToast('Enter a daily goal of at least 250 ml.', 'warning');
      return;
    }
    const saved = await hydrationRepository.setDailyTargetMl(val);
    await load();
    setEditingTarget(false);
    showToast(`Daily hydration target set to ${saved} ml.`, 'success');
  };

  if (!summary) {
    return (
      <Card variant="midnight" padding="lg">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Filling celestial carafe...
        </p>
      </Card>
    );
  }

  const fillFraction = Math.min(1, summary.percentCompleted / 100);
  // Inner carafe liquid height maps from y=148 (empty) to y=42 (full)
  const maxWaterH = 106;
  const waterH = Math.round(fillFraction * maxWaterH);
  const waterY = 148 - waterH;
  const reminderEnabled = settings?.notifications.hydration ?? true;

  return (
    <Card
      variant="celestial"
      ornate
      padding="lg"
      className="watercolor-wash-card watercolor-paper stardust-overlay relative overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="starlight">
              <Droplets className="h-3 w-3" /> Celestial Water Station
            </Badge>
            {summary.goalReached && (
              <Badge tone="arcane">
                <Sparkles className="h-3 w-3" /> Goal Complete (+25 XP)
              </Badge>
            )}
          </div>
          <h3 className="font-heading mt-1.5 text-xl font-semibold">
            Daily Hydration ({summary.dateKey})
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {summary.goalReached
              ? 'Daily goal reached — cat hydration prompts paused for today.'
              : reminderEnabled
                ? `Gentle prompts every ${settings?.notifications.hydrationIntervalMinutes ?? 90}m (${settings?.notifications.wakingHoursStart ?? '07:30'}–${settings?.notifications.wakingHoursEnd ?? '22:00'})`
                : 'Hydration prompts paused'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title={reminderEnabled ? 'Hydration reminders enabled' : 'Hydration reminders muted'}
            onClick={async () => {
              if (!settings) return;
              await updateSettings({
                notifications: { ...settings.notifications, hydration: !reminderEnabled },
              });
              showToast(
                !reminderEnabled ? 'Hydration reminders enabled.' : 'Hydration reminders muted.',
                'info'
              );
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-white/10"
            style={{
              border: '1px solid var(--border-subtle)',
              color: reminderEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
            }}
          >
            <Bell className="h-3 w-3" />
            {reminderEnabled ? 'Reminders On' : 'Reminders Off'}
          </button>

          <button
            type="button"
            onClick={() => {
              setTargetDraft(String(summary.targetMl));
              setEditingTarget((v) => !v);
            }}
            aria-label="Edit hydration target"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-white/10"
            style={{ border: '1px solid var(--border-subtle)', color: 'var(--accent-primary)' }}
          >
            <Pencil className="h-3 w-3" /> Goal
          </button>
        </div>
      </div>

      {editingTarget && (
        <div
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl p-2.5"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-brass)' }}
        >
          <span className="text-xs font-medium">Daily Target (ml):</span>
          <Input
            type="number"
            min="250"
            max="8000"
            value={targetDraft}
            onChange={(e) => setTargetDraft(e.target.value)}
            className="w-28 py-1 text-sm"
          />
          <Button size="sm" onClick={handleSaveTarget}>
            Save
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEditingTarget(false)}>
            Cancel
          </Button>
        </div>
      )}

      {/* Illustration + Totals & Quick Buttons */}
      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[120px_1fr]">
        {/* Animated Watercolour Celestial Bottle SVG */}
        <div className="mx-auto flex flex-col items-center">
          <svg
            width="112"
            height="164"
            viewBox="0 0 112 164"
            fill="none"
            aria-label={`Hydration bottle ${summary.percentCompleted}% full`}
          >
            <defs>
              <clipPath id={clipId}>
                <path d="M40 38 C40 46 24 54 24 72 L24 140 C24 148 31 152 56 152 C81 152 88 148 88 140 L88 72 C88 54 72 46 72 38 Z" />
              </clipPath>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B8D4E8" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#7EAED6" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#9B86CF" stopOpacity="0.86" />
              </linearGradient>
            </defs>

            {/* Soft aura behind glass */}
            <circle cx="56" cy="98" r="46" fill="rgba(184, 212, 232, 0.08)" />

            {/* Cork / Crescent Stopper */}
            <rect x="45" y="18" width="22" height="10" rx="3" fill="#9B86CF" fillOpacity="0.55" stroke="#B8D4E8" strokeWidth="1.2" />
            <path d="M56 6l1.4 3.2L60.6 10.6l-3.2 1.4L56 15.2l-1.4-3.2-3.2-1.4 3.2-1.4L56 6Z" fill="#F0DE8A" />

            {/* Liquid fill inside clipped bottle */}
            <g clipPath={`url(#${clipId})`}>
              <rect
                x="20"
                y={waterY}
                width="72"
                height={waterH + 16}
                fill={`url(#${gradId})`}
                style={{ transition: 'y 450ms ease, height 450ms ease' }}
              />
              {waterH > 4 && (
                <>
                  <path
                    d={`M20 ${waterY} Q38 ${waterY - 4} 56 ${waterY} T92 ${waterY}`}
                    stroke="#E5E9F2"
                    strokeWidth="1.6"
                    strokeOpacity="0.65"
                    fill="none"
                  />
                  {/* Tiny floating bubbles & stars */}
                  <circle cx="42" cy={Math.min(144, waterY + 18)} r="2" fill="#E5E9F2" opacity="0.6" />
                  <circle cx="66" cy={Math.min(142, waterY + 28)} r="1.5" fill="#F0DE8A" opacity="0.75" />
                  <circle cx="52" cy={Math.min(145, waterY + 40)} r="1.3" fill="#E5E9F2" opacity="0.5" />
                </>
              )}
            </g>

            {/* Glass Carafe Outline */}
            <path
              d="M42 28 L70 28 L70 38 C70 46 88 54 88 72 L88 140 C88 148 81 152 56 152 C31 152 24 148 24 140 L24 72 C24 54 42 46 42 38 Z"
              stroke="#B8D4E8"
              strokeWidth="1.8"
              strokeOpacity="0.82"
              fill="rgba(229, 233, 242, 0.04)"
            />
            {/* Glass specular highlight */}
            <path
              d="M32 76 L32 135"
              stroke="#E5E9F2"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeOpacity="0.35"
            />
          </svg>
          <span className="text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>
            {summary.percentCompleted}%
          </span>
        </div>

        {/* Metrics & Controls */}
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-2 text-center sm:text-left">
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Today</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-secondary)' }}>
                {summary.totalMl} ml
              </div>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Remaining</div>
              <div className="text-base font-bold">
                {summary.remainingMl} ml
              </div>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Target</div>
              <div className="text-base font-bold" style={{ color: 'var(--accent-primary)' }}>
                {summary.targetMl} ml
              </div>
            </div>
          </div>

          {/* Quick-Add Buttons */}
          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((ml) => (
              <Button
                key={ml}
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => handleAdd(ml)}
                icon={<Plus className="h-3.5 w-3.5" />}
                style={{ borderColor: 'var(--border-brass)', color: 'var(--text-primary)' }}
              >
                {ml} ml
              </Button>
            ))}
            <Button
              size="sm"
              variant="ghost"
              disabled={busy || summary.entries.length === 0}
              onClick={handleUndo}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Undo
            </Button>
          </div>

          {/* Custom Amount Form */}
          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <Input
              type="number"
              min="1"
              max="5000"
              aria-label="Custom water amount in ml"
              placeholder="Custom ml (e.g. 300)"
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              className="py-1.5 text-sm"
            />
            <Button type="submit" size="sm" variant="primary" disabled={busy}>
              Add Water
            </Button>
          </form>
        </div>
      </div>

      {/* Expandable Daily & Weekly History */}
      <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          className="flex w-full cursor-pointer items-center justify-between text-xs font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>Daily Entries ({summary.entries.length}) & 7-Day Hydration History</span>
          {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showHistory && (() => {
          const trendSeries = trendRange === '7d' ? week : month;
          const activeAvg =
            trendSeries.length > 0
              ? Math.round(trendSeries.reduce((sum, d) => sum + d.totalMl, 0) / trendSeries.length)
              : 0;
          const goalDays = trendSeries.filter((d) => d.totalMl >= d.targetMl).length;
          return (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {/* 7-Day / 30-Day Trend Chart */}
              <div className="rounded-xl p-3" style={{ background: 'var(--bg-input)' }}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                    {trendRange === '7d' ? 'Past 7 Days' : 'Past 30 Days'} · Avg {activeAvg} ml ({goalDays}d hit)
                  </span>
                  <div className="flex gap-1 text-[10px]">
                    {(['7d', '30d'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setTrendRange(r)}
                        className="cursor-pointer rounded px-1.5 py-0.5 font-semibold"
                        style={{
                          background: trendRange === r ? 'var(--accent-primary)' : 'transparent',
                          color: trendRange === r ? 'var(--text-on-accent)' : 'var(--text-muted)',
                        }}
                      >
                        {r.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div
                  className="grid items-end gap-1 h-24"
                  style={{ gridTemplateColumns: `repeat(${trendSeries.length}, minmax(0, 1fr))` }}
                >
                  {trendSeries.map((day) => (
                    <div
                      key={day.dateKey}
                      className="flex flex-col items-center gap-1 h-full justify-end"
                      title={`${day.dateKey}: ${day.totalMl} ml`}
                    >
                      {trendRange === '7d' && (
                        <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
                          {day.totalMl > 0 ? day.totalMl : ''}
                        </span>
                      )}
                      <div className="w-full max-w-[20px] flex-1 flex items-end rounded-xs bg-white/5 overflow-hidden">
                        <div
                          className="w-full rounded-t-xs"
                          style={{
                            height: `${Math.max(day.totalMl > 0 ? 8 : 0, day.percent)}%`,
                            background: day.percent >= 100 ? 'var(--accent-arcane)' : 'var(--accent-primary)',
                          }}
                        />
                      </div>
                      {trendRange === '7d' && (
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {day.weekdayLabel.slice(0, 2)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Today's Entries */}
              <div className="rounded-xl p-3 max-h-36 overflow-y-auto space-y-1.5" style={{ background: 'var(--bg-input)' }}>
                <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Today’s Log
                </div>
                {summary.entries.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    No water logged yet today — choose a glass size above.
                  </p>
                ) : (
                  summary.entries.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between text-xs">
                      <span>
                        <strong>{entry.amountMl} ml</strong>{' '}
                        <span style={{ color: 'var(--text-muted)' }}>
                          · {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${entry.amountMl} ml entry`}
                        onClick={async () => {
                          await hydrationRepository.deleteIntake(entry.id);
                          await load();
                          if (onHydrationChange) await onHydrationChange();
                        }}
                        className="cursor-pointer rounded p-1 hover:bg-white/10"
                        style={{ color: 'var(--accent-blush)' }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </Card>
  );
}
