import React, { useCallback, useEffect, useId, useState } from 'react';
import {
  Bell,
  Bluetooth,
  ChevronDown,
  ChevronUp,
  Footprints,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import {
  stepsRepository,
  type StepsDaySummary,
  type StepsTrendPoint,
} from '../../data/repositories/stepsRepository';
import { getLocalDateKey } from '../../data/treasuryCalculations';
import type { ActivityLog } from '../../types/models';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/FormFields';

const QUICK_STEP_AMOUNTS = [500, 1000, 2500, 5000];

export function StepsWidget({
  onStepsChange,
}: {
  onStepsChange?: () => void | Promise<void>;
}) {
  const { settings, updateSettings, refreshProfile } = useApp();
  const { showToast } = useToast();
  const ringGradId = useId();

  const [todayKey] = useState(() => getLocalDateKey());
  const [summary, setSummary] = useState<StepsDaySummary | null>(null);
  const [week, setWeek] = useState<StepsTrendPoint[]>([]);
  const [month, setMonth] = useState<StepsTrendPoint[]>([]);
  const [recentEntries, setRecentEntries] = useState<ActivityLog[]>([]);
  const [trendRange, setTrendRange] = useState<'7d' | '30d'>('7d');
  const [customSteps, setCustomSteps] = useState('');
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState('8000');
  const [showHistory, setShowHistory] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await stepsRepository.getSummaryForDate(todayKey);
    setSummary(res.today);
    setWeek(res.week);
    setMonth(res.month);
    setRecentEntries(res.recentEntries);
  }, [todayKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (steps: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await stepsRepository.addSteps(steps, todayKey);
      await load();
      await refreshProfile();
      if (onStepsChange) await onStepsChange();
      if (res.xpAwarded) {
        showToast('Daily step goal reached! +25 XP earned.', 'success');
      } else {
        showToast(`Logged +${steps.toLocaleString()} steps.`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to log steps.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customSteps);
    if (!Number.isFinite(val) || val <= 0) {
      showToast('Enter a positive step count.', 'warning');
      return;
    }
    setCustomSteps('');
    await handleAdd(val);
  };

  const handleUndo = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const removed = await stepsRepository.undoLastEntry(todayKey);
      if (!removed) {
        showToast('No step entries today to undo.', 'info');
        return;
      }
      await load();
      if (onStepsChange) await onStepsChange();
      showToast(`Removed ${removed.steps.toLocaleString()} steps.`, 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTarget = async () => {
    const val = Number(targetDraft);
    if (!Number.isFinite(val) || val < 500) {
      showToast('Enter a daily step target of at least 500.', 'warning');
      return;
    }
    const saved = await stepsRepository.setDailyTargetSteps(val);
    await load();
    setEditingTarget(false);
    showToast(`Daily steps goal set to ${saved.toLocaleString()}.`, 'success');
  };

  const handleCheckDeviceSync = () => {
    const hasBluetooth = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
    if (hasBluetooth) {
      setDeviceStatus(
        'Web Bluetooth is available in this browser, though standard Android/OS pedometer counters require the planned mobile companion app. Log real steps manually below — Oraculum never invents counts.'
      );
    } else {
      setDeviceStatus(
        'This browser does not expose hardware step counters. Log steps manually below whenever you check your phone or watch — Oraculum never invents counts.'
      );
    }
  };

  if (!summary) {
    return (
      <Card variant="midnight" padding="lg">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Charting footsteps...
        </p>
      </Card>
    );
  }

  const reminderEnabled = settings?.notifications.steps !== false;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(100, summary.percentCompleted) / 100);
  const trendSeries = trendRange === '7d' ? week : month;
  const activeAvg =
    trendSeries.length > 0
      ? Math.round(trendSeries.reduce((sum, d) => sum + d.steps, 0) / trendSeries.length)
      : 0;
  const goalDays = trendSeries.filter((d) => d.steps >= d.targetSteps).length;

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
            <Badge tone="arcane">
              <Footprints className="h-3 w-3" /> Moonlit Steps
            </Badge>
            {summary.goalReached && (
              <Badge tone="starlight">
                <Sparkles className="h-3 w-3" /> Goal Complete (+25 XP)
              </Badge>
            )}
          </div>
          <h3 className="font-heading mt-1.5 text-xl font-semibold">
            Daily Steps ({summary.dateKey})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title={reminderEnabled ? 'Movement nudges enabled' : 'Movement nudges muted'}
            onClick={async () => {
              if (!settings) return;
              await updateSettings({
                notifications: { ...settings.notifications, steps: !reminderEnabled },
              });
              showToast(
                !reminderEnabled ? 'Movement reminders enabled.' : 'Movement reminders muted.',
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
            {reminderEnabled ? 'Nudges On' : 'Nudges Off'}
          </button>

          <button
            type="button"
            onClick={() => {
              setTargetDraft(String(summary.targetSteps));
              setEditingTarget((v) => !v);
            }}
            aria-label="Edit steps goal"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-white/10"
            style={{ border: '1px solid var(--border-subtle)', color: 'var(--accent-primary)' }}
          >
            <Pencil className="h-3 w-3" /> Goal
          </button>

          <button
            type="button"
            onClick={handleCheckDeviceSync}
            title="Check device step sync support"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] hover:bg-white/10"
            style={{ border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <Bluetooth className="h-3 w-3" /> Sync
          </button>
        </div>
      </div>

      {deviceStatus && (
        <div
          className="mt-3 flex items-start justify-between gap-2 rounded-xl p-2.5 text-xs"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          <span>{deviceStatus}</span>
          <button
            type="button"
            onClick={() => setDeviceStatus(null)}
            className="cursor-pointer opacity-70 hover:opacity-100"
            aria-label="Close sync info"
          >
            ×
          </button>
        </div>
      )}

      {editingTarget && (
        <div
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl p-2.5"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-brass)' }}
        >
          <span className="text-xs font-medium">Daily Step Target:</span>
          <Input
            type="number"
            min="500"
            max="100000"
            step="500"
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

      <div className="mt-4 grid items-center gap-5 sm:grid-cols-[120px_1fr]">
        {/* Celestial Compass Steps Ring SVG */}
        <div className="mx-auto flex flex-col items-center">
          <div className="relative flex h-28 w-28 items-center justify-center">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-label={`Steps ring ${summary.percentCompleted}%`}>
              <defs>
                <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--accent-arcane)" />
                  <stop offset="100%" stopColor="var(--accent-primary)" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="7"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={`url(#${ringGradId})`}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 450ms ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <Footprints className="mb-0.5 h-4 w-4" style={{ color: 'var(--accent-arcane)' }} />
              <span className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>
                {summary.percentCompleted}%
              </span>
            </div>
          </div>
          <span className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {summary.goalReached
              ? 'Goal complete today'
              : summary.totalSteps === 0
                ? 'Awaiting footsteps'
                : `~${(summary.totalSteps * 0.00075).toFixed(1)} km`}
          </span>
        </div>

        {/* Metrics & Step Entry Controls */}
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-2 text-center sm:text-left">
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Today</div>
              <div className="text-base font-bold" style={{ color: 'var(--text-secondary)' }}>
                {summary.totalSteps.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Remaining</div>
              <div className="text-base font-bold">
                {summary.remainingSteps.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl p-2.5" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Target</div>
              <div className="text-base font-bold" style={{ color: 'var(--accent-primary)' }}>
                {summary.targetSteps.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_STEP_AMOUNTS.map((amt) => (
              <Button
                key={amt}
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => handleAdd(amt)}
                icon={<Plus className="h-3.5 w-3.5" />}
                style={{ borderColor: 'var(--border-brass)', color: 'var(--text-primary)' }}
              >
                {amt.toLocaleString()}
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

          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <Input
              type="number"
              min="1"
              max="100000"
              aria-label="Manual steps count"
              placeholder="Enter steps (e.g. 3400)"
              value={customSteps}
              onChange={(e) => setCustomSteps(e.target.value)}
              className="py-1.5 text-sm"
            />
            <Button type="submit" size="sm" variant="primary" disabled={busy}>
              Log Steps
            </Button>
          </form>
        </div>
      </div>

      {/* Expandable 7-Day / 30-Day Trends & History */}
      <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          className="flex w-full cursor-pointer items-center justify-between text-xs font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>
            Steps History ({summary.entries.length} today) · Weekly & Monthly Trends
          </span>
          {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showHistory && (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {/* 7d / 30d Trend Bars */}
            <div className="rounded-xl p-3" style={{ background: 'var(--bg-input)' }}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                  {trendRange === '7d' ? 'Past 7 Days' : 'Past 30 Days'} · Avg {activeAvg.toLocaleString()} ({goalDays}d hit)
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
                  <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end" title={`${day.dateKey}: ${day.steps.toLocaleString()} steps`}>
                    <div className="w-full max-w-[18px] flex-1 flex items-end rounded-xs bg-white/5 overflow-hidden">
                      <div
                        className="w-full rounded-t-xs"
                        style={{
                          height: `${Math.max(day.steps > 0 ? 8 : 0, day.percent)}%`,
                          background: day.steps >= day.targetSteps ? 'var(--accent-primary)' : 'var(--accent-arcane)',
                        }}
                      />
                    </div>
                    {trendRange === '7d' && (
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {day.label.slice(0, 2)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Historical Log Records */}
            <div className="rounded-xl p-3 max-h-36 overflow-y-auto space-y-1.5" style={{ background: 'var(--bg-input)' }}>
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                Recorded Step Logs
              </div>
              {recentEntries.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No step entries recorded yet.
                </p>
              ) : (
                recentEntries.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between text-xs">
                    <span>
                      <strong>{entry.steps.toLocaleString()} steps</strong>{' '}
                      <span style={{ color: 'var(--text-muted)' }}>· {entry.date}</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${entry.steps} steps entry`}
                      onClick={async () => {
                        await stepsRepository.deleteEntry(entry.id);
                        await load();
                        if (onStepsChange) await onStepsChange();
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
        )}
      </div>
    </Card>
  );
}
