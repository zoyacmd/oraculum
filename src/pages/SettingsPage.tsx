import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Cat,
  Clock,
  Download,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { markUserAudioInteraction, playTwinkleChime } from '../data/chimeSound';
import {
  backupService,
  hashPasscode,
  type BackupPreviewSummary,
} from '../data/repositories/backupService';
import { hydrationRepository } from '../data/repositories/hydrationRepository';
import { treasuryRepository } from '../data/repositories/treasuryRepository';
import { AVATAR_OPTIONS, AvatarEmblem } from '../components/celestial/CelestialArt';
import { CompanionSettingsSection } from '../components/companion/CompanionSettingsSection';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/Modal';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { FieldLabel, Input, Select, Textarea, Toggle } from '../components/ui/FormFields';
import type {
  AvatarId,
  FontScaleOption,
  LengthUnit,
  ThemeTokens,
  VolumeUnit,
  WeekdayName,
  WeightUnit,
} from '../types/models';

type SettingsTab = 'profile' | 'appearance' | 'companion' | 'schedule' | 'units' | 'notifications' | 'privacy';

const TABS: TabItem<SettingsTab>[] = [
  { id: 'profile', label: 'Profile', icon: <User className="h-3.5 w-3.5" /> },
  { id: 'appearance', label: 'Appearance', icon: <Palette className="h-3.5 w-3.5" /> },
  { id: 'companion', label: 'Companion', icon: <Cat className="h-3.5 w-3.5" /> },
  { id: 'schedule', label: 'Schedule', icon: <Clock className="h-3.5 w-3.5" /> },
  { id: 'units', label: 'Units', icon: <Ruler className="h-3.5 w-3.5" /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell className="h-3.5 w-3.5" /> },
  { id: 'privacy', label: 'Privacy & Data', icon: <Lock className="h-3.5 w-3.5" /> },
];

const WEEKDAYS: WeekdayName[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const EQUIPMENT_OPTIONS = [
  'Bodyweight only',
  'Yoga mat',
  'Dumbbells',
  'Resistance bands',
  'Pull-up bar',
  'Jump rope',
  'Kettlebell',
  'Full gym access',
];

export function SettingsPage() {
  const {
    profile,
    settings,
    themes,
    activeTheme,
    updateProfile,
    updateSettings,
    selectTheme,
    saveCustomTheme,
    deleteCustomTheme,
    refreshAll,
  } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab') as SettingsTab | null;
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    tabFromUrl && TABS.some((t) => t.id === tabFromUrl) ? tabFromUrl : 'profile'
  );

  useEffect(() => {
    if (tabFromUrl && TABS.some((t) => t.id === tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (!profile || !settings) return null;

  return (
    <div className="space-y-6">
      <Tabs items={TABS} active={activeTab} onChange={handleTabChange} />

      {activeTab === 'profile' && (
        <ProfileSettingsSection
          profile={profile}
          onSave={async (patch) => {
            await updateProfile(patch);
            showToast('Profile saved.', 'success');
          }}
        />
      )}

      {activeTab === 'appearance' && (
        <AppearanceSettingsSection
          settings={settings}
          themes={themes}
          activeTheme={activeTheme}
          onSelectTheme={async (id) => {
            await selectTheme(id);
            showToast('Theme updated.', 'success');
          }}
          onUpdateSettings={async (patch) => {
            await updateSettings(patch);
            showToast('Appearance preference saved.', 'success');
          }}
          onSaveCustomTheme={async (input) => {
            await saveCustomTheme(input);
            showToast(`Custom theme "${input.name}" saved & applied.`, 'success');
          }}
          onDeleteCustomTheme={async (id) => {
            await deleteCustomTheme(id);
            showToast('Custom theme deleted.', 'info');
          }}
          onReplayOpening={() => navigate('/welcome')}
          onReplayOnboarding={() => navigate('/onboarding')}
        />
      )}

      {activeTab === 'companion' && (
        <CompanionSettingsSection
          settings={settings}
          onSave={async (patch) => {
            await updateSettings(patch);
          }}
          onOpenNotificationsTab={() => handleTabChange('notifications')}
          showToast={showToast}
        />
      )}

      {activeTab === 'schedule' && (
        <ScheduleSettingsSection
          settings={settings}
          onSave={async (schedule) => {
            await updateSettings({ schedule });
            showToast('Schedule & curfew constraints saved.', 'success');
          }}
        />
      )}

      {activeTab === 'units' && (
        <UnitsSettingsSection
          settings={settings}
          onSave={async (patch) => {
            await updateSettings({
              units: patch.units,
              hydrationGoalMl: patch.hydrationGoalMl,
              stepsGoalDaily: patch.stepsGoalDaily,
              timezone: patch.timezone,
            });
            await hydrationRepository.setDailyTargetMl(patch.hydrationGoalMl);
            await treasuryRepository.updateConfig({ dailyBudget: patch.dailyBudget });
            showToast('Units, daily targets & timezone saved.', 'success');
          }}
        />
      )}

      {activeTab === 'notifications' && (
        <NotificationsSettingsSection
          settings={settings}
          onSave={async (notifications) => {
            await updateSettings({ notifications });
            showToast('Reminder preferences saved.', 'success');
          }}
        />
      )}

      {activeTab === 'privacy' && (
        <PrivacySettingsSection
          settings={settings}
          onUpdatePrivacy={async (privacy) => {
            await updateSettings({ privacy });
          }}
          onUpdateBackupPrefs={async (patch) => {
            await updateSettings(patch);
          }}
          onRefreshAll={refreshAll}
        />
      )}
    </div>
  );
}

/* ---------------- Profile Tab ---------------- */
function ProfileSettingsSection({
  profile,
  onSave,
}: {
  profile: NonNullable<ReturnType<typeof useApp>['profile']>;
  onSave: (patch: Partial<typeof profile>) => Promise<void>;
}) {
  const { showToast } = useToast();
  const [name, setName] = useState(profile.name);
  const [characterTitle, setCharacterTitle] = useState(profile.characterTitle);
  const [bio, setBio] = useState(profile.bio);
  const [avatarId, setAvatarId] = useState<AvatarId>(profile.avatarId);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(profile.avatarDataUrl);
  const [goals, setGoals] = useState<string[]>(profile.personalGoals);
  const [newGoal, setNewGoal] = useState('');

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500_000) {
      showToast('Please choose an image smaller than 500 KB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Please enter a character or preferred name.', 'warning');
      return;
    }
    await onSave({
      name: name.trim(),
      characterTitle: characterTitle.trim() || 'Wandering Scholar',
      bio: bio.trim(),
      avatarId,
      avatarDataUrl,
      personalGoals: goals,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card variant="midnight" padding="lg">
        <div className="mb-5 flex flex-wrap items-center gap-4">
          <AvatarEmblem avatarId={avatarId} avatarDataUrl={avatarDataUrl} size={64} />
          <div className="flex-1">
            <h2 className="font-heading text-xl font-semibold">Seeker Identity</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Level {profile.level} · {profile.totalXp} Total XP
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
              style={{
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Image
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
            {avatarDataUrl && (
              <Button variant="ghost" size="sm" onClick={() => setAvatarDataUrl(undefined)}>
                Use Emblem
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="prof-name">Preferred Name</FieldLabel>
            <Input
              id="prof-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel htmlFor="prof-title">Character Title</FieldLabel>
            <Input
              id="prof-title"
              value={characterTitle}
              onChange={(e) => setCharacterTitle(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4">
          <FieldLabel htmlFor="prof-bio">Personal Motto or Bio</FieldLabel>
          <Textarea
            id="prof-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <div className="mt-5">
          <FieldLabel>Celestial Emblem</FieldLabel>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {AVATAR_OPTIONS.map((opt) => {
              const selected = !avatarDataUrl && avatarId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => {
                    setAvatarDataUrl(undefined);
                    setAvatarId(opt.id);
                  }}
                  className="flex cursor-pointer flex-col items-center gap-1 rounded-xl p-2 transition-all"
                  style={{
                    background: selected ? 'var(--bg-surface-elevated)' : 'var(--bg-input)',
                    border: selected
                      ? '1px solid var(--accent-primary)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <AvatarEmblem avatarId={opt.id} size={30} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <FieldLabel htmlFor="prof-goal">Personal Goals</FieldLabel>
          <div className="flex gap-2">
            <Input
              id="prof-goal"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (newGoal.trim()) {
                    setGoals((prev) => [...prev, newGoal.trim()]);
                    setNewGoal('');
                  }
                }
              }}
              placeholder="Add a personal intention..."
            />
            <Button
              variant="secondary"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                if (!newGoal.trim()) return;
                setGoals((prev) => [...prev, newGoal.trim()]);
                setNewGoal('');
              }}
            >
              Add
            </Button>
          </div>
          {goals.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {goals.map((g, idx) => (
                <li
                  key={`${g}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm"
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span>{g}</span>
                  <button
                    type="button"
                    onClick={() => setGoals((prev) => prev.filter((_, i) => i !== idx))}
                    className="cursor-pointer opacity-70 hover:opacity-100"
                    aria-label="Remove goal"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <Button type="submit" variant="primary">
            Save Profile
          </Button>
        </div>
      </Card>
    </form>
  );
}

/* ---------------- Appearance Tab ---------------- */
function AppearanceSettingsSection({
  settings,
  themes,
  activeTheme,
  onSelectTheme,
  onUpdateSettings,
  onSaveCustomTheme,
  onDeleteCustomTheme,
  onReplayOpening,
  onReplayOnboarding,
}: {
  settings: NonNullable<ReturnType<typeof useApp>['settings']>;
  themes: ReturnType<typeof useApp>['themes'];
  activeTheme: ReturnType<typeof useApp>['activeTheme'];
  onSelectTheme: (id: string) => Promise<void>;
  onUpdateSettings: (patch: Partial<typeof settings>) => Promise<void>;
  onSaveCustomTheme: (input: {
    id?: string;
    name: string;
    description: string;
    mode: 'dark' | 'light';
    tokens: ThemeTokens;
  }) => Promise<void>;
  onDeleteCustomTheme: (id: string) => Promise<void>;
  onReplayOpening: () => void;
  onReplayOnboarding: () => void;
}) {
  const { showToast } = useToast();
  const [customName, setCustomName] = useState('Candlelit Study');
  const [customMode, setCustomMode] = useState<'dark' | 'light'>('dark');
  const [bgCanvas, setBgCanvas] = useState(activeTheme.tokens.bgCanvas);
  const [bgSurface, setBgSurface] = useState(activeTheme.tokens.bgSurface);
  const [bgTavern, setBgTavern] = useState(activeTheme.tokens.bgTavern);
  const [textPrimary, setTextPrimary] = useState(activeTheme.tokens.textPrimary);
  const [accentPrimary, setAccentPrimary] = useState(activeTheme.tokens.accentPrimary);
  const [accentArcane, setAccentArcane] = useState(activeTheme.tokens.accentArcane);

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      showToast('Please enter a name for your custom theme.', 'warning');
      return;
    }
    const isLight = customMode === 'light';
    await onSaveCustomTheme({
      name: customName.trim(),
      description: 'Custom user-crafted palette.',
      mode: customMode,
      tokens: {
        ...activeTheme.tokens,
        bgCanvas,
        bgSurface,
        bgSurfaceElevated: bgSurface,
        bgInput: isLight ? '#FAF6EC' : bgCanvas,
        bgTavern,
        textPrimary,
        textSecondary: isLight ? textPrimary : '#C8DDEB',
        textMuted: isLight ? '#6D5E52' : '#93A4C3',
        textOnAccent: isLight ? '#FAF6EC' : '#101426',
        accentPrimary,
        accentArcane,
        borderSubtle: isLight ? 'rgba(73, 56, 47, 0.2)' : 'rgba(200, 221, 235, 0.16)',
        borderBrass: `${accentPrimary}66`,
      },
    });
  };

  return (
    <div className="space-y-6">
      <Card variant="midnight" padding="lg">
        <h2 className="font-heading text-xl font-semibold">Themes</h2>
        <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          The Midnight Celestial Tavern theme is the default. Switch or build your own below.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {themes.map((theme) => {
            const active = theme.id === activeTheme.id;
            return (
              <div
                key={theme.id}
                className="flex flex-col justify-between rounded-xl p-3.5 transition-all"
                style={{
                  background: theme.tokens.bgSurface,
                  color: theme.tokens.textPrimary,
                  border: active
                    ? `2px solid ${theme.tokens.accentPrimary}`
                    : `1px solid ${theme.tokens.borderSubtle}`,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{theme.name}</span>
                    {!theme.isBuiltIn && <Badge tone="arcane">Custom</Badge>}
                  </div>
                  <p className="mt-1 text-xs opacity-80">{theme.description}</p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {[
                      theme.tokens.bgCanvas,
                      theme.tokens.bgTavern,
                      theme.tokens.accentPrimary,
                      theme.tokens.accentArcane,
                    ].map((swatch, idx) => (
                      <span
                        key={idx}
                        className="h-4 w-4 rounded-full border border-white/25"
                        style={{ background: swatch }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!theme.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomTheme(theme.id)}
                        aria-label={`Delete theme ${theme.name}`}
                        className="cursor-pointer rounded p-1 opacity-75 hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <Button
                      size="sm"
                      variant={active ? 'primary' : 'secondary'}
                      onClick={() => onSelectTheme(theme.id)}
                    >
                      {active ? 'Active' : 'Apply'}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Custom Theme Builder */}
      <Card variant="midnight" padding="lg">
        <form onSubmit={handleSaveTheme} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-xl font-semibold">Custom Theme Studio</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Create and save your own atmosphere to IndexedDB.
              </p>
            </div>
            <Sparkles className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="theme-name">Theme Name</FieldLabel>
              <Input
                id="theme-name"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="theme-mode">Base Variant</FieldLabel>
              <Select
                id="theme-mode"
                value={customMode}
                onChange={(e) => setCustomMode(e.target.value as 'dark' | 'light')}
              >
                <option value="dark">Dark (Midnight)</option>
                <option value="light">Light (Parchment)</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Canvas', val: bgCanvas, set: setBgCanvas },
              { label: 'Surface', val: bgSurface, set: setBgSurface },
              { label: 'Tavern Wood', val: bgTavern, set: setBgTavern },
              { label: 'Text', val: textPrimary, set: setTextPrimary },
              { label: 'Starlight', val: accentPrimary, set: setAccentPrimary },
              { label: 'Arcane', val: accentArcane, set: setAccentArcane },
            ].map((picker) => (
              <label
                key={picker.label}
                className="flex cursor-pointer items-center justify-between rounded-lg p-2.5 text-xs"
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span>{picker.label}</span>
                <input
                  type="color"
                  value={picker.val}
                  onChange={(e) => picker.set(e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary">
              Save & Apply Custom Theme
            </Button>
          </div>
        </form>
      </Card>

      {/* Typography, Motion & Opening Replay */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <h2 className="font-heading text-xl font-semibold">Readability & Motion</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="font-scale">Interface Text Scale</FieldLabel>
            <Select
              id="font-scale"
              value={settings.fontScale}
              onChange={(e) =>
                onUpdateSettings({ fontScale: e.target.value as FontScaleOption })
              }
            >
              <option value="sm">Compact (94%)</option>
              <option value="md">Default (100%)</option>
              <option value="lg">Comfortable (106%)</option>
            </Select>
          </div>
        </div>

        <Toggle
          checked={settings.reducedMotion}
          onChange={(val) => onUpdateSettings({ reducedMotion: val })}
          label="Reduced Motion"
          description="Disables twinkling stars, tavern sign sway, and decorative transitions."
        />

        <div className="flex flex-wrap gap-3 pt-2">
          <Button variant="secondary" onClick={onReplayOpening}>
            Replay Opening Screen
          </Button>
          <Button variant="ghost" onClick={onReplayOnboarding}>
            Re-open Onboarding Setup
          </Button>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Schedule Tab ---------------- */
function ScheduleSettingsSection({
  settings,
  onSave,
}: {
  settings: NonNullable<ReturnType<typeof useApp>['settings']>;
  onSave: (schedule: typeof settings.schedule) => Promise<void>;
}) {
  const [schedule, setSchedule] = useState(settings.schedule);

  const toggleDay = (day: WeekdayName) => {
    setSchedule((prev) => ({
      ...prev,
      restDays: prev.restDays.includes(day)
        ? prev.restDays.filter((d) => d !== day)
        : [...prev.restDays, day],
    }));
  };

  const toggleEquipment = (item: string) => {
    setSchedule((prev) => ({
      ...prev,
      availableEquipment: prev.availableEquipment.includes(item)
        ? prev.availableEquipment.filter((i) => i !== item)
        : [...prev.availableEquipment, item],
    }));
  };

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await onSave(schedule);
      }}
    >
      <Card variant="midnight" padding="lg" className="space-y-5">
        <div>
          <h2 className="font-heading text-xl font-semibold">University, Work & Curfew</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            All time windows and curfew constraints are user-configurable preferences.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="sch-uni-s">University Start</FieldLabel>
            <Input
              id="sch-uni-s"
              type="time"
              value={schedule.universityStart}
              onChange={(e) => setSchedule({ ...schedule, universityStart: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sch-uni-e">University End</FieldLabel>
            <Input
              id="sch-uni-e"
              type="time"
              value={schedule.universityEnd}
              onChange={(e) => setSchedule({ ...schedule, universityEnd: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sch-work-s" hint="Optional">
              Work Start
            </FieldLabel>
            <Input
              id="sch-work-s"
              type="time"
              value={schedule.workStart}
              onChange={(e) => setSchedule({ ...schedule, workStart: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="sch-work-e" hint="Optional">
              Work End
            </FieldLabel>
            <Input
              id="sch-work-e"
              type="time"
              value={schedule.workEnd}
              onChange={(e) => setSchedule({ ...schedule, workEnd: e.target.value })}
            />
          </div>
        </div>

        <Toggle
          checked={schedule.curfewEnabled}
          onChange={(checked) => setSchedule({ ...schedule, curfewEnabled: checked })}
          label="Enforce Curfew Constraint"
          description="Ensures evening Side Quests never suggest leaving campus after your curfew."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {schedule.curfewEnabled && (
            <div>
              <FieldLabel htmlFor="sch-curfew">Curfew Time</FieldLabel>
              <Input
                id="sch-curfew"
                type="time"
                value={schedule.curfewTime}
                onChange={(e) => setSchedule({ ...schedule, curfewTime: e.target.value })}
              />
            </div>
          )}
          <div>
            <FieldLabel htmlFor="sch-limit">Daily Side Quest Limit</FieldLabel>
            <Input
              id="sch-limit"
              type="number"
              min={1}
              max={10}
              value={schedule.dailySideQuestLimit}
              onChange={(e) =>
                setSchedule({
                  ...schedule,
                  dailySideQuestLimit: Math.max(1, Math.min(10, Number(e.target.value) || 3)),
                })
              }
            />
          </div>
        </div>

        <div>
          <FieldLabel>Rest Days</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const active = schedule.restDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium"
                  style={{
                    background: active ? 'rgba(214, 166, 177, 0.2)' : 'var(--bg-input)',
                    color: active ? 'var(--accent-blush)' : 'var(--text-secondary)',
                    border: active
                      ? '1px solid var(--accent-blush)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <FieldLabel>Available Exercise Equipment</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((item) => {
              const active = schedule.availableEquipment.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleEquipment(item)}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium"
                  style={{
                    background: active ? 'rgba(244, 219, 105, 0.16)' : 'var(--bg-input)',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    border: active
                      ? '1px solid var(--border-brass)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary">
            Save Schedule
          </Button>
        </div>
      </Card>
    </form>
  );
}

/* ---------------- Units & Targets Tab ---------------- */
function UnitsSettingsSection({
  settings,
  onSave,
}: {
  settings: NonNullable<ReturnType<typeof useApp>['settings']>;
  onSave: (patch: {
    units: typeof settings.units;
    hydrationGoalMl: number;
    stepsGoalDaily: number;
    dailyBudget: number;
    timezone: string;
  }) => Promise<void>;
}) {
  const [units, setUnits] = useState(settings.units);
  const [hydrationGoalMl, setHydrationGoalMl] = useState(String(settings.hydrationGoalMl ?? 2000));
  const [stepsGoalDaily, setStepsGoalDaily] = useState(String(settings.stepsGoalDaily ?? 8000));
  const [dailyBudget, setDailyBudget] = useState('500');
  const [timezone, setTimezone] = useState(
    settings.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
  );

  useEffect(() => {
    void treasuryRepository.getConfig().then((cfg) => {
      setDailyBudget(String(cfg.dailyBudget));
    });
  }, []);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await onSave({
          units,
          hydrationGoalMl: Math.max(250, Math.round(Number(hydrationGoalMl) || 2000)),
          stepsGoalDaily: Math.max(500, Math.round(Number(stepsGoalDaily) || 8000)),
          dailyBudget: Math.max(0, Number(dailyBudget) || 0),
          timezone: timezone.trim() || 'Local',
        });
      }}
    >
      <Card variant="midnight" padding="lg" className="space-y-5">
        <div>
          <h2 className="font-heading text-xl font-semibold">Units, Currency & Daily Targets</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Defaults to kg, cm, ml, and INR across Sanctuary, Observatory hydration, and Treasury.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="unit-w">Weight</FieldLabel>
            <Select
              id="unit-w"
              value={units.weight}
              onChange={(e) => setUnits({ ...units, weight: e.target.value as WeightUnit })}
            >
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="unit-l">Body Measurements</FieldLabel>
            <Select
              id="unit-l"
              value={units.length}
              onChange={(e) => setUnits({ ...units, length: e.target.value as LengthUnit })}
            >
              <option value="cm">Centimetres (cm)</option>
              <option value="in">Inches (in)</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="unit-v">Hydration Volume</FieldLabel>
            <Select
              id="unit-v"
              value={units.volume}
              onChange={(e) => setUnits({ ...units, volume: e.target.value as VolumeUnit })}
            >
              <option value="ml">Millilitres (ml)</option>
              <option value="oz">Fluid Ounces (oz)</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="unit-c">Currency</FieldLabel>
            <Select
              id="unit-c"
              value={units.currency}
              onChange={(e) => setUnits({ ...units, currency: e.target.value })}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="JPY">JPY (¥)</option>
              <option value="AUD">AUD ($)</option>
              <option value="CAD">CAD ($)</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="unit-hyd">Daily Hydration Goal (ml)</FieldLabel>
            <Input
              id="unit-hyd"
              type="number"
              min="250"
              step="50"
              value={hydrationGoalMl}
              onChange={(e) => setHydrationGoalMl(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="unit-steps">Daily Steps Goal</FieldLabel>
            <Input
              id="unit-steps"
              type="number"
              min="500"
              step="500"
              value={stepsGoalDaily}
              onChange={(e) => setStepsGoalDaily(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="unit-allow">Daily Spending Allowance ({units.currency})</FieldLabel>
            <Input
              id="unit-allow"
              type="number"
              min="0"
              step="any"
              value={dailyBudget}
              onChange={(e) => setDailyBudget(e.target.value)}
            />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="unit-tz">Timezone</FieldLabel>
          <Input
            id="unit-tz"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="e.g. Asia/Kolkata"
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary">
            Save Units & Targets
          </Button>
        </div>
      </Card>
    </form>
  );
}

/* ---------------- Notifications & Cat Familiar Tab ---------------- */
function NotificationsSettingsSection({
  settings,
  onSave,
}: {
  settings: NonNullable<ReturnType<typeof useApp>['settings']>;
  onSave: (notifications: typeof settings.notifications) => Promise<void>;
}) {
  const { showToast } = useToast();
  const [notif, setNotif] = useState(settings.notifications);
  const [customReminderDraft, setCustomReminderDraft] = useState('');
  const [browserPerm, setBrowserPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const customList = notif.customCatReminders ?? [];

  const handleRequestBrowserPermission = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Browser notifications are not supported in this browser.', 'warning');
      return;
    }
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      setNotif((prev) => ({ ...prev, browserNotificationsEnabled: true }));
      showToast('Browser notification permission granted.', 'success');
    } else {
      setNotif((prev) => ({ ...prev, browserNotificationsEnabled: false }));
      showToast('Browser notification permission was not granted; reminders stay in-app.', 'info');
    }
  };

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await onSave(notif);
      }}
      className="space-y-6"
    >
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div>
          <h2 className="font-heading text-xl font-semibold">Reminders & Notification Centre</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Customise in-app categories, quiet hours, and gentle reminders from the Black Cat Familiar.
          </p>
        </div>

        <Toggle
          checked={notif.enabled}
          onChange={(val) => setNotif({ ...notif, enabled: val })}
          label="Enable In-App Reminders"
          description="Master switch for Oraculum's local reminders."
        />

        <Toggle
          checked={notif.catCompanionEnabled !== false}
          onChange={(val) => setNotif({ ...notif, catCompanionEnabled: val })}
          label="Enable Black Cat Companion"
          description="Allows your midnight familiar to occasionally deliver gentle water, study, reading, and rest reminders (never while typing or studying)."
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <FieldLabel htmlFor="n-freq">Reminder Frequency</FieldLabel>
            <Select
              id="n-freq"
              value={notif.frequency ?? 'balanced'}
              onChange={(e) =>
                setNotif({
                  ...notif,
                  frequency: e.target.value as 'minimal' | 'balanced' | 'frequent',
                })
              }
            >
              <option value="minimal">Minimal (Quiet)</option>
              <option value="balanced">Balanced</option>
              <option value="frequent">Frequent</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="n-snooze">Snooze Duration</FieldLabel>
            <Select
              id="n-snooze"
              value={String(notif.snoozeMinutes ?? 30)}
              onChange={(e) =>
                setNotif({
                  ...notif,
                  snoozeMinutes: Number(e.target.value) || 30,
                })
              }
            >
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="n-q-start">Quiet Hours Start</FieldLabel>
            <Input
              id="n-q-start"
              type="time"
              value={notif.quietHoursStart ?? '22:00'}
              onChange={(e) => setNotif({ ...notif, quietHoursStart: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="n-q-end">Quiet Hours End</FieldLabel>
            <Input
              id="n-q-end"
              type="time"
              value={notif.quietHoursEnd ?? '07:30'}
              onChange={(e) => setNotif({ ...notif, quietHoursEnd: e.target.value })}
            />
          </div>
        </div>

        {/* Enchanted Twinkle Sound & Volume Controls */}
        <div
          className="space-y-3 rounded-xl p-3.5"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
        >
          <Toggle
            checked={notif.soundEnabled !== false}
            onChange={(val) => setNotif({ ...notif, soundEnabled: val })}
            label="Enchanted Twinkle Chime"
            description="Plays a delicate, non-looping celestial chime when your familiar arrives with a new reminder (only after browser interaction)."
          />
          <div className="flex flex-wrap items-center gap-3 px-1">
            <label htmlFor="cat-vol" className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
              Volume ({Math.round((notif.soundVolume ?? 0.45) * 100)}%)
            </label>
            <input
              id="cat-vol"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={notif.soundVolume ?? 0.45}
              onChange={(e) => setNotif({ ...notif, soundVolume: Number(e.target.value) })}
              className="min-w-[140px] flex-1 cursor-pointer accent-[var(--accent-primary)]"
              disabled={notif.soundEnabled === false}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                markUserAudioInteraction();
                const played = playTwinkleChime(notif.soundVolume ?? 0.45, true);
                if (!played) showToast('Sound preview blocked by browser.', 'warning');
              }}
            >
              Preview Chime
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <FieldLabel htmlFor="n-hyd-int">Hydration Reminder Interval</FieldLabel>
            <Select
              id="n-hyd-int"
              value={String(notif.hydrationIntervalMinutes ?? 90)}
              onChange={(e) =>
                setNotif({
                  ...notif,
                  hydrationIntervalMinutes: Number(e.target.value) || 90,
                })
              }
            >
              <option value="45">Every 45 minutes</option>
              <option value="60">Every 60 minutes</option>
              <option value="90">Every 90 minutes</option>
              <option value="120">Every 2 hours</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="n-wake-start">Waking Hours Start</FieldLabel>
            <Input
              id="n-wake-start"
              type="time"
              value={notif.wakingHoursStart ?? '07:30'}
              onChange={(e) => setNotif({ ...notif, wakingHoursStart: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="n-wake-end">Waking Hours End</FieldLabel>
            <Input
              id="n-wake-end"
              type="time"
              value={notif.wakingHoursEnd ?? '22:00'}
              onChange={(e) => setNotif({ ...notif, wakingHoursEnd: e.target.value })}
            />
          </div>
        </div>

        <Toggle
          checked={notif.quietHoursEnabled !== false}
          onChange={(val) => setNotif({ ...notif, quietHoursEnabled: val })}
          label="Respect Quiet Hours & Stop Goal-Complete Hydration Prompts"
          description="Pauses companion nudges during sleep hours and automatically stops hydration prompts once today's water goal is met."
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="n-aff-time">Daily Affirmation Time</FieldLabel>
            <Input
              id="n-aff-time"
              type="time"
              value={notif.affirmationTime}
              onChange={(e) => setNotif({ ...notif, affirmationTime: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel htmlFor="n-eve-time">Evening Reflection Time</FieldLabel>
            <Input
              id="n-eve-time"
              type="time"
              value={notif.eveningReflectionTime}
              onChange={(e) => setNotif({ ...notif, eveningReflectionTime: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <Toggle
            checked={notif.hydration}
            onChange={(v) => setNotif({ ...notif, hydration: v })}
            label="Hydration Check-ins"
          />
          <Toggle
            checked={notif.study}
            onChange={(v) => setNotif({ ...notif, study: v })}
            label="Study Reminders"
          />
          <Toggle
            checked={notif.reading !== false}
            onChange={(v) => setNotif({ ...notif, reading: v })}
            label="Reading Goal Reminders"
          />
          <Toggle
            checked={notif.almanac}
            onChange={(v) => setNotif({ ...notif, almanac: v })}
            label="Tasks & Almanac Deadlines"
          />
          <Toggle
            checked={notif.habits !== false}
            onChange={(v) => setNotif({ ...notif, habits: v })}
            label="Habit Check-ins"
          />
          <Toggle
            checked={Boolean(notif.finance)}
            onChange={(v) => setNotif({ ...notif, finance: v })}
            label="Treasury Budget Reminders"
          />
          <Toggle
            checked={notif.workouts !== false}
            onChange={(v) => setNotif({ ...notif, workouts: v })}
            label="Workout Reminders"
          />
          <Toggle
            checked={notif.steps !== false}
            onChange={(v) => setNotif({ ...notif, steps: v })}
            label="Daily Steps & Movement Nudges"
          />
          <Toggle
            checked={notif.quests}
            onChange={(v) => setNotif({ ...notif, quests: v })}
            label="Quests & Adventures"
          />
          <Toggle
            checked={notif.dailyAffirmation}
            onChange={(v) => setNotif({ ...notif, dailyAffirmation: v })}
            label="Daily Constellation"
          />
        </div>

        {/* Custom Black Cat Reminders */}
        <div
          className="space-y-3 rounded-xl p-3.5"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
        >
          <FieldLabel htmlFor="cat-custom-rem">Custom Black Cat Reminders</FieldLabel>
          <div className="flex gap-2">
            <Input
              id="cat-custom-rem"
              placeholder="e.g. Check laboratory notes before evening!"
              value={customReminderDraft}
              onChange={(e) => setCustomReminderDraft(e.target.value)}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const clean = customReminderDraft.trim();
                if (!clean || customList.includes(clean)) return;
                setNotif({ ...notif, customCatReminders: [...customList, clean] });
                setCustomReminderDraft('');
              }}
            >
              Add
            </Button>
          </div>
          {customList.length > 0 && (
            <div className="space-y-1.5">
              {customList.map((rem) => (
                <div
                  key={rem}
                  className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs"
                  style={{ background: 'var(--bg-surface)' }}
                >
                  <span>“{rem}”</span>
                  <button
                    type="button"
                    aria-label="Remove custom reminder"
                    onClick={() =>
                      setNotif({
                        ...notif,
                        customCatReminders: customList.filter((r) => r !== rem),
                      })
                    }
                    className="cursor-pointer"
                    style={{ color: 'var(--accent-blush)' }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Honest Browser Notification Permission Control */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 text-xs"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}
        >
          <div>
            <div className="font-semibold">
              Browser Desktop Notifications ({browserPerm})
            </div>
            <p className="mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {browserPerm === 'granted'
                ? 'Permission granted in this browser.'
                : 'Not enabled unless you explicitly grant browser permission.'}
            </p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={handleRequestBrowserPermission}>
            {browserPerm === 'granted' ? 'Permission Granted' : 'Request Permission'}
          </Button>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary">
            Save Reminder Preferences
          </Button>
        </div>
      </Card>
    </form>
  );
}

/* ---------------- Privacy & Data Tab ---------------- */
function PrivacySettingsSection({
  settings,
  onUpdatePrivacy,
  onUpdateBackupPrefs,
  onRefreshAll,
}: {
  settings: NonNullable<ReturnType<typeof useApp>['settings']>;
  onUpdatePrivacy: (privacy: typeof settings.privacy) => Promise<void>;
  onUpdateBackupPrefs: (patch: { lastBackupAt?: string; autoBackupEnabled?: boolean }) => Promise<void>;
  onRefreshAll: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [pinDraft, setPinDraft] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    rawJson: string;
    summary: BackupPreviewSummary;
  } | null>(null);

  const autoSnapshot = backupService.getAutoLocalSnapshot();

  const handleSetJournalPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinDraft.trim().length < 4) {
      showToast('Please choose a passcode of at least 4 characters.', 'warning');
      return;
    }
    const hash = await hashPasscode(pinDraft.trim());
    await onUpdatePrivacy({
      ...settings.privacy,
      journalLockEnabled: true,
      journalPinHash: hash,
    });
    setPinDraft('');
    showToast('Journal lock passcode saved locally.', 'success');
  };

  const handleExport = async () => {
    const payload = await backupService.exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oraculum-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await onUpdateBackupPrefs({ lastBackupAt: payload.exportedAt });
    showToast('Backup JSON downloaded.', 'success');
  };

  const handleImportSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = backupService.inspectBackup(text);
      setPendingImport({ rawJson: text, summary });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid backup file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold">Privacy & Journal Lock</h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              All journals, health metrics, cycle logs, and finances stay inside your browser’s local IndexedDB. Local-first storage does not automatically sync across devices.
            </p>
          </div>
          <Lock className="h-5 w-5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
        </div>

        <Toggle
          checked={settings.privacy.journalLockEnabled}
          onChange={async (checked) => {
            if (checked && !settings.privacy.journalPinHash) {
              showToast('Set a 4+ character journal passcode below to enable Journal Lock.', 'info');
              return;
            }
            await onUpdatePrivacy({ ...settings.privacy, journalLockEnabled: checked });
            showToast(checked ? 'Journal Lock enabled.' : 'Journal Lock disabled.', 'info');
          }}
          label="Enable Scriptorium Journal Lock"
          description={
            settings.privacy.journalPinHash
              ? 'Passcode configured. Scriptorium will prompt for it when opened.'
              : 'Configure a passcode below before enabling.'
          }
        />

        <form onSubmit={handleSetJournalPin} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <FieldLabel htmlFor="priv-pin">
              {settings.privacy.journalPinHash ? 'Update Journal Passcode' : 'Set Journal Passcode'}
            </FieldLabel>
            <Input
              id="priv-pin"
              type="password"
              minLength={4}
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value)}
              placeholder="Minimum 4 characters"
            />
          </div>
          <Button type="submit" variant="secondary">
            Save Passcode
          </Button>
        </form>

        <Toggle
          checked={settings.privacy.showMenstrualTracker}
          onChange={async (checked) => {
            await onUpdatePrivacy({ ...settings.privacy, showMenstrualTracker: checked });
            showToast('Sanctuary privacy preference updated.', 'info');
          }}
          label="Enable Optional Cycle Tracker in Sanctuary"
          description="Kept hidden and private unless explicitly turned on."
        />
      </Card>

      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-xl font-semibold">Data Portability, Validation & Backup</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Export full JSON backups anytime. Imported files are validated and previewed before replacing your browser data.
            </p>
          </div>
          <Badge tone={settings.lastBackupAt ? 'starlight' : 'neutral'}>
            {settings.lastBackupAt
              ? `Last backup: ${new Date(settings.lastBackupAt).toLocaleString()}`
              : 'No manual backup yet'}
          </Badge>
        </div>

        <Toggle
          checked={Boolean(settings.autoBackupEnabled)}
          onChange={async (checked) => {
            try {
              if (checked) {
                const ts = await backupService.saveAutoLocalSnapshot();
                await onUpdateBackupPrefs({ autoBackupEnabled: true, lastBackupAt: ts });
                showToast('Automatic local snapshot enabled and saved.', 'success');
              } else {
                await onUpdateBackupPrefs({ autoBackupEnabled: false });
              }
            } catch (err) {
              showToast(err instanceof Error ? err.message : 'Unable to save snapshot.', 'error');
            }
          }}
          label="Automatic Local Browser Snapshot"
          description={
            autoSnapshot
              ? `Latest local snapshot saved ${new Date(autoSnapshot.savedAt).toLocaleString()} (in browser localStorage).`
              : 'Keeps a secondary local snapshot inside this browser for quick recovery.'
          }
        />

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" icon={<Download className="h-4 w-4" />} onClick={handleExport}>
            Export Backup (JSON)
          </Button>

          <Button
            variant="secondary"
            onClick={async () => {
              try {
                const ts = await backupService.saveAutoLocalSnapshot();
                await onUpdateBackupPrefs({ lastBackupAt: ts });
                showToast('Saved local recovery snapshot.', 'success');
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Snapshot failed.', 'error');
              }
            }}
          >
            Save Local Snapshot Now
          </Button>

          <label
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors"
            style={{
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Upload className="h-4 w-4" />
            Import Backup (JSON)
            <input type="file" accept="application/json,.json" className="hidden" onChange={handleImportSelect} />
          </label>

          <Button
            variant="danger"
            icon={<RotateCcw className="h-4 w-4" />}
            onClick={() => setResetConfirmOpen(true)}
          >
            Reset All Local Data
          </Button>
        </div>

        <div
          className="flex items-start gap-2.5 rounded-xl p-3 text-xs"
          style={{
            background: 'rgba(214, 166, 177, 0.08)',
            border: '1px solid rgba(214, 166, 177, 0.25)',
            color: 'var(--text-secondary)',
          }}
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-blush)' }} />
          <span>
            Importing a backup shows a record-count confirmation before overwriting data so nothing is replaced accidentally.
          </span>
        </div>
      </Card>

      {/* Pre-Import Validation & Accidental-Overwrite Prevention Dialog */}
      <ConfirmDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={async () => {
          if (!pendingImport) return;
          await backupService.importAllData(pendingImport.rawJson);
          await onRefreshAll();
          setPendingImport(null);
          showToast('Validated backup restored successfully.', 'success');
        }}
        title="Confirm Backup Restore"
        message={
          pendingImport
            ? `Validated Oraculum backup exported on ${new Date(pendingImport.summary.exportedAt).toLocaleString()} (${pendingImport.summary.totalRecords} total records: ${pendingImport.summary.counts.journalEntries} journal entries, ${pendingImport.summary.counts.readingBooks} books, ${pendingImport.summary.counts.financeTransactions} transactions, ${pendingImport.summary.counts.tasks} tasks, ${pendingImport.summary.counts.workoutSessions} workouts). Restore now?`
            : ''
        }
        confirmLabel="Restore Validated Backup"
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={async () => {
          await backupService.resetAllData();
          await onRefreshAll();
          showToast('All local data cleared and restored to defaults.', 'info');
        }}
        title="Reset all Oraculum data?"
        message="This permanently erases all local profile settings, custom themes, and stored records in this browser. Export a JSON backup first if you want a copy."
        confirmLabel="Yes, Reset Everything"
        danger
      />
    </div>
  );
}
