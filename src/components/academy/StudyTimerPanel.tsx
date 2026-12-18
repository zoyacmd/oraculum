import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useStudyTimer, type StudyTimerMode } from '../../context/StudyTimerContext';
import { useToast } from '../../context/ToastContext';
import { academyRepository } from '../../data/repositories/academyRepository';
import { getLocalDateKey } from '../../data/treasuryCalculations';
import type { StudySession, StudySubject } from '../../types/models';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FieldLabel, Input, Select } from '../ui/FormFields';

export function StudyTimerPanel({
  contextLabel = 'Study Timer',
  onSessionsChanged,
}: {
  contextLabel?: string;
  onSessionsChanged?: () => void | Promise<void>;
}) {
  const { refreshProfile } = useApp();
  const { showToast } = useToast();
  const {
    timerMode,
    customMin,
    secondsVal,
    running,
    selectedSubjectId,
    sessionTopics,
    manualMin,
    switchTimerMode,
    updateCustomMinutes,
    toggleRunning,
    resetTimer,
    setSelectedSubjectId,
    setSessionTopics,
    setManualMin,
    getElapsedMinutesForSave,
    formatClock,
  } = useStudyTimer();

  const todayKey = getLocalDateKey();

  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [addingSubject, setAddingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  const loadStudyData = useCallback(async () => {
    const [sb, ss] = await Promise.all([
      academyRepository.listSubjects(),
      academyRepository.listSessions(),
    ]);
    setSubjects(sb);
    setSessions(ss);
  }, []);

  useEffect(() => {
    void loadStudyData();
  }, [loadStudyData]);

  const ringProgress = useMemo(() => {
    if (timerMode === 'stopwatch') return Math.min(100, Math.round((secondsVal % 3600) / 36));
    const total =
      timerMode === 'pomodoro'
        ? 25 * 60
        : timerMode === 'break'
          ? 5 * 60
          : Math.max(1, customMin) * 60;
    return Math.min(100, Math.max(0, Math.round(((total - secondsVal) / total) * 100)));
  }, [timerMode, secondsVal, customMin]);

  const todayMinutes = useMemo(
    () => sessions.filter((s) => s.date === todayKey).reduce((sum, s) => sum + s.durationMin, 0),
    [sessions, todayKey]
  );

  const totalMinutes = useMemo(
    () => sessions.reduce((sum, s) => sum + s.durationMin, 0),
    [sessions]
  );

  const bySubject = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      map.set(s.subjectName, (map.get(s.subjectName) ?? 0) + s.durationMin);
    }
    return Array.from(map.entries())
      .map(([name, minutes]) => ({ name, minutes }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 5);
  }, [sessions]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Persistent Celestial Study Timer */}
      <Card variant="celestial" ornate padding="lg" className="space-y-4 text-center lg:col-span-5">
        <div className="flex items-center justify-between">
          <Badge tone="arcane">{contextLabel}</Badge>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Continues running across realms
          </span>
        </div>

        <div className="flex flex-wrap justify-center gap-1.5">
          {(
            [
              { id: 'pomodoro', label: 'Pomodoro 25m' },
              { id: 'break', label: 'Break 5m' },
              { id: 'stopwatch', label: 'Stopwatch' },
              { id: 'custom', label: 'Custom' },
            ] as Array<{ id: StudyTimerMode; label: string }>
          ).map((m) => (
            <Button
              key={m.id}
              size="sm"
              variant={timerMode === m.id ? 'primary' : 'secondary'}
              onClick={() => switchTimerMode(m.id)}
            >
              {m.label}
            </Button>
          ))}
        </div>

        {timerMode === 'custom' && !running && (
          <div className="mx-auto flex max-w-[200px] items-center gap-2">
            <Input
              type="number"
              min="1"
              max="180"
              aria-label="Custom study minutes"
              value={customMin}
              onChange={(e) => updateCustomMinutes(Number(e.target.value) || 30)}
            />
            <span className="text-xs">min</span>
          </div>
        )}

        {/* Celestial Ring + Clock */}
        <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-full"
            style={{
              background: 'radial-gradient(circle, var(--surface-arcane-soft), transparent 72%)',
              boxShadow: running ? '0 0 28px var(--glow-accent)' : 'none',
            }}
          />
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id="academy-timer-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-arcane)" />
                <stop offset="100%" stopColor="var(--accent-primary)" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="5"
            />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="url(#academy-timer-ring)"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 52}`}
              strokeDashoffset={`${2 * Math.PI * 52 * (1 - ringProgress / 100)}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-display text-3xl font-bold tracking-wider" style={{ color: 'var(--accent-primary)' }}>
              {formatClock(secondsVal)}
            </div>
            <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              {timerMode} {running ? '· active' : ''}
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-2">
          <Button
            variant="primary"
            icon={running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            onClick={toggleRunning}
          >
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button
            variant="secondary"
            icon={<RotateCcw className="h-4 w-4" />}
            onClick={resetTimer}
          >
            Reset
          </Button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const subj = subjects.find((s) => s.id === selectedSubjectId);
            const duration = Math.max(1, Number(manualMin) || getElapsedMinutesForSave());
            const persistedMode: StudySession['sessionType'] =
              timerMode === 'break' ? 'custom' : timerMode;
            const res = await academyRepository.addStudySession({
              subjectId: subj?.id,
              subjectName: subj ? subj.name : 'General Study',
              durationMin: duration,
              sessionType: persistedMode,
              topicsCovered: sessionTopics,
              notes: '',
              date: todayKey,
            });
            setSessionTopics('');
            await loadStudyData();
            await refreshProfile();
            if (onSessionsChanged) await onSessionsChanged();
            showToast(
              res.xpAwarded
                ? `Logged ${duration}m study session (+XP earned).`
                : `Logged ${duration}m study session.`,
              'success'
            );
          }}
          className="space-y-2.5 border-t pt-4 text-left"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="shared-st-subj">Subject</FieldLabel>
            <button
              type="button"
              onClick={() => setAddingSubject((v) => !v)}
              className="cursor-pointer text-[11px] underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              {addingSubject ? 'Cancel' : '+ New Subject'}
            </button>
          </div>

          {addingSubject ? (
            <div className="flex gap-2">
              <Input
                placeholder="Subject name..."
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={async () => {
                  if (!newSubjectName.trim()) return;
                  const created = await academyRepository.addSubject({
                    name: newSubjectName.trim(),
                    code: '',
                    priority: 'medium',
                    topics: [],
                    notes: '',
                    color: '#9B86CF',
                  });
                  setNewSubjectName('');
                  setAddingSubject(false);
                  await loadStudyData();
                  setSelectedSubjectId(created.id);
                }}
              >
                Add
              </Button>
            </div>
          ) : (
            <Select
              id="shared-st-subj"
              aria-label="Study subject"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
            >
              <option value="">General Study</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.code ? `(${s.code})` : ''}
                </option>
              ))}
            </Select>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <FieldLabel htmlFor="shared-st-min">Minutes to Log</FieldLabel>
              <Input
                id="shared-st-min"
                type="number"
                min="1"
                value={manualMin}
                onChange={(e) => setManualMin(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="shared-st-top">Topic Covered</FieldLabel>
              <Input
                id="shared-st-top"
                placeholder="Chapter / Topic"
                value={sessionTopics}
                onChange={(e) => setSessionTopics(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" variant="primary" className="w-full">
            Save Study Session
          </Button>
        </form>
      </Card>

      {/* Right: Study Statistics & Session History */}
      <Card variant="midnight" padding="lg" className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" style={{ color: 'var(--accent-arcane)' }} />
            <h3 className="font-heading text-xl font-semibold">Study Statistics & History</h3>
          </div>
          <div className="flex gap-2">
            <Badge tone="starlight">Today: {todayMinutes} min</Badge>
            <Badge tone="arcane">All time: {totalMinutes} min</Badge>
          </div>
        </div>

        {bySubject.length > 0 && (
          <div
            className="space-y-2 rounded-xl p-3.5"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              By Subject
            </p>
            {bySubject.map((item) => {
              const pct = Math.min(100, Math.round((item.minutes / Math.max(1, totalMinutes)) * 100));
              return (
                <div key={item.name} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium">{item.name}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {item.minutes} min ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--bg-surface)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: 'var(--accent-arcane)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sessions.length === 0 ? (
          <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No study sessions recorded yet. Start a timer or log study minutes on the left.
          </p>
        ) : (
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs"
                style={{ background: 'var(--bg-input)' }}
              >
                <div>
                  <div className="text-sm font-semibold">{s.subjectName}</div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {s.date} · {s.sessionType}
                    {s.topicsCovered ? ` · ${s.topicsCovered}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="starlight">{s.durationMin} min</Badge>
                  <button
                    type="button"
                    aria-label="Delete study session"
                    onClick={async () => {
                      await academyRepository.deleteStudySession(s.id);
                      await loadStudyData();
                      if (onSessionsChanged) await onSessionsChanged();
                    }}
                    className="cursor-pointer rounded p-1 hover:bg-white/10"
                    style={{ color: 'var(--accent-blush)' }}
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
  );
}
