import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import {
  AVATAR_OPTIONS,
  AvatarEmblem,
  ConstellationDivider,
  StarfieldBackdrop,
} from '../components/celestial/CelestialArt';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { FieldLabel, Input, Select, Toggle } from '../components/ui/FormFields';
import type { AvatarId, LengthUnit, VolumeUnit, WeekdayName, WeightUnit } from '../types/models';

const TITLE_PRESETS = [
  'Wandering Scholar',
  'Stargazer Apprentice',
  'Night-Owl Chronicler',
  'Tavern Alchemist',
  'Quiet Wayfarer',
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

const EQUIPMENT_PRESETS = [
  'Bodyweight only',
  'Yoga mat',
  'Dumbbells',
  'Resistance bands',
  'Pull-up bar',
  'Jump rope',
  'Full gym access',
];

const CURRENCY_OPTIONS = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD'];

export function OnboardingPage() {
  const { profile, settings, themes, updateProfile, updateSettings, selectTheme } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(profile?.name ?? 'Seeker');
  const [characterTitle, setCharacterTitle] = useState(
    profile?.characterTitle ?? 'Wandering Scholar'
  );
  const [avatarId, setAvatarId] = useState<AvatarId>(profile?.avatarId ?? 'owl');

  const [weightUnit, setWeightUnit] = useState<WeightUnit>(settings?.units.weight ?? 'kg');
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>(settings?.units.length ?? 'cm');
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(settings?.units.volume ?? 'ml');
  const [currency, setCurrency] = useState(settings?.units.currency ?? 'INR');

  const [universityStart, setUniversityStart] = useState(
    settings?.schedule.universityStart ?? '09:00'
  );
  const [universityEnd, setUniversityEnd] = useState(settings?.schedule.universityEnd ?? '16:00');
  const [workStart, setWorkStart] = useState(settings?.schedule.workStart ?? '');
  const [workEnd, setWorkEnd] = useState(settings?.schedule.workEnd ?? '');
  const [curfewEnabled, setCurfewEnabled] = useState(settings?.schedule.curfewEnabled ?? true);
  const [curfewTime, setCurfewTime] = useState(settings?.schedule.curfewTime ?? '19:00');
  const [restDays, setRestDays] = useState<WeekdayName[]>(
    settings?.schedule.restDays ?? ['Sunday']
  );
  const [equipment, setEquipment] = useState<string[]>(
    settings?.schedule.availableEquipment ?? ['Bodyweight only']
  );

  const [goals, setGoals] = useState<string[]>(profile?.personalGoals ?? []);
  const [goalDraft, setGoalDraft] = useState('');
  const [remindersEnabled, setRemindersEnabled] = useState(
    settings?.notifications.enabled ?? true
  );
  const [affirmationTime, setAffirmationTime] = useState(
    settings?.notifications.affirmationTime ?? '08:30'
  );

  const toggleRestDay = (day: WeekdayName) => {
    setRestDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleEquipment = (item: string) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    );
  };

  const addGoal = () => {
    const trimmed = goalDraft.trim();
    if (!trimmed) return;
    setGoals((prev) => [...prev, trimmed]);
    setGoalDraft('');
  };

  const finishOnboarding = async (skipRemaining = false) => {
    setSaving(true);
    const displayName = name.trim() || 'Seeker';
    try {
      await updateProfile({
        name: displayName,
        characterTitle: characterTitle.trim() || 'Wandering Scholar',
        avatarId,
        personalGoals: skipRemaining ? profile?.personalGoals ?? [] : goals,
        hasSeenOpening: true,
        onboardingCompleted: true,
      });
      await updateSettings({
        units: {
          weight: weightUnit,
          length: lengthUnit,
          volume: volumeUnit,
          currency: currency || 'INR',
        },
        schedule: {
          universityStart,
          universityEnd,
          workStart,
          workEnd,
          curfewEnabled,
          curfewTime,
          restDays,
          availableEquipment: equipment.length > 0 ? equipment : ['Bodyweight only'],
          dailySideQuestLimit: settings?.schedule.dailySideQuestLimit ?? 3,
        },
        notifications: {
          ...(settings?.notifications ?? {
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
          }),
          enabled: remindersEnabled,
          affirmationTime,
        },
      });
      showToast(`Welcome to The Observatory, ${displayName}.`, 'success');
      navigate('/observatory', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const steps = ['Identity', 'Atmosphere & Units', 'Daily Rhythm', 'Intentions'];

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center px-4 py-6"
      style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <StarfieldBackdrop />

      <div className="relative z-10 w-full max-w-2xl">
        <div className="mb-4 text-center">
          <p
            className="font-display text-xs tracking-[0.26em] uppercase"
            style={{ color: 'var(--accent-primary)' }}
          >
            ORACULUM · Optional Setup
          </p>
          <h1 className="font-heading mt-1 text-3xl font-semibold">
            Shape Your Personal Universe
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Everything here is optional and can be changed later in Settings.
          </p>
        </div>

        {/* Progress Constellation */}
        <div className="mb-4 flex items-center justify-between gap-2 px-2">
          {steps.map((label, index) => {
            const active = index === step;
            const done = index < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className="flex flex-1 cursor-pointer flex-col items-center gap-1.5 text-center"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors"
                  style={{
                    background: active
                      ? 'var(--accent-primary)'
                      : done
                        ? 'rgba(244, 219, 105, 0.22)'
                        : 'var(--bg-surface)',
                    color: active ? 'var(--text-on-accent)' : 'var(--accent-primary)',
                    border: '1px solid var(--border-brass)',
                  }}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span
                  className="text-[11px] font-medium"
                  style={{ color: active ? 'var(--text-primary)' : 'var(--text-muted)' }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <Card variant="celestial" padding="lg">
          {step === 0 && (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <AvatarEmblem avatarId={avatarId} size={64} />
                <div>
                  <h2 className="font-heading text-xl font-semibold">Who enters the tavern?</h2>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Choose a preferred name, character title, and celestial emblem.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="onb-name">Preferred Name</FieldLabel>
                  <Input
                    id="onb-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seeker"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="onb-title">Character Title</FieldLabel>
                  <Input
                    id="onb-title"
                    value={characterTitle}
                    onChange={(e) => setCharacterTitle(e.target.value)}
                    placeholder="Wandering Scholar"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TITLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCharacterTitle(preset)}
                    className="cursor-pointer rounded-full px-2.5 py-1 text-xs transition-colors"
                    style={{
                      background:
                        characterTitle === preset
                          ? 'rgba(244, 219, 105, 0.16)'
                          : 'var(--bg-input)',
                      color:
                        characterTitle === preset
                          ? 'var(--accent-primary)'
                          : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div>
                <FieldLabel>Select Emblem</FieldLabel>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-5">
                  {AVATAR_OPTIONS.map((opt) => {
                    const selected = avatarId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAvatarId(opt.id)}
                        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl p-2 text-center transition-all"
                        style={{
                          background: selected ? 'var(--bg-surface-elevated)' : 'var(--bg-input)',
                          border: selected
                            ? '1px solid var(--accent-primary)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <AvatarEmblem avatarId={opt.id} size={36} />
                        <span className="truncate text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-heading text-xl font-semibold">Atmosphere & Units</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Preview the built-in visual themes and pick your everyday measurement units.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {themes.filter((t) => t.isBuiltIn).map((theme) => {
                  const selected = settings?.activeThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => selectTheme(theme.id)}
                      className="cursor-pointer rounded-xl p-3 text-left transition-all"
                      style={{
                        background: theme.tokens.bgSurface,
                        color: theme.tokens.textPrimary,
                        border: selected
                          ? `2px solid ${theme.tokens.accentPrimary}`
                          : `1px solid ${theme.tokens.borderSubtle}`,
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-semibold">{theme.name}</span>
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ background: theme.tokens.accentPrimary }}
                        />
                      </div>
                      <p className="text-[11px] opacity-80">{theme.description}</p>
                    </button>
                  );
                })}
              </div>

              <ConstellationDivider />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <FieldLabel htmlFor="onb-weight">Weight</FieldLabel>
                  <Select
                    id="onb-weight"
                    value={weightUnit}
                    onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="lb">Pounds (lb)</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="onb-length">Length</FieldLabel>
                  <Select
                    id="onb-length"
                    value={lengthUnit}
                    onChange={(e) => setLengthUnit(e.target.value as LengthUnit)}
                  >
                    <option value="cm">Centimetres (cm)</option>
                    <option value="in">Inches (in)</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="onb-vol">Hydration</FieldLabel>
                  <Select
                    id="onb-vol"
                    value={volumeUnit}
                    onChange={(e) => setVolumeUnit(e.target.value as VolumeUnit)}
                  >
                    <option value="ml">Millilitres (ml)</option>
                    <option value="oz">Fluid oz (oz)</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="onb-curr">Currency</FieldLabel>
                  <Select
                    id="onb-curr"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <div>
                <h2 className="font-heading text-xl font-semibold">Daily Rhythm & Constraints</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Helps Side Quests respect your university schedule, curfew, rest days, and equipment.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="onb-uni-start">University Start</FieldLabel>
                  <Input
                    id="onb-uni-start"
                    type="time"
                    value={universityStart}
                    onChange={(e) => setUniversityStart(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="onb-uni-end">University End</FieldLabel>
                  <Input
                    id="onb-uni-end"
                    type="time"
                    value={universityEnd}
                    onChange={(e) => setUniversityEnd(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="onb-work-start" hint="Optional">
                    Work Start
                  </FieldLabel>
                  <Input
                    id="onb-work-start"
                    type="time"
                    value={workStart}
                    onChange={(e) => setWorkStart(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="onb-work-end" hint="Optional">
                    Work End
                  </FieldLabel>
                  <Input
                    id="onb-work-end"
                    type="time"
                    value={workEnd}
                    onChange={(e) => setWorkEnd(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <Toggle
                  checked={curfewEnabled}
                  onChange={setCurfewEnabled}
                  label="Respect Evening Curfew"
                  description="Side quests after curfew stay indoors, quiet, and campus-safe."
                />
                {curfewEnabled && (
                  <div className="max-w-xs">
                    <FieldLabel htmlFor="onb-curfew">Curfew Time</FieldLabel>
                    <Input
                      id="onb-curfew"
                      type="time"
                      value={curfewTime}
                      onChange={(e) => setCurfewTime(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div>
                <FieldLabel>Rest Days</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS.map((day) => {
                    const active = restDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleRestDay(day)}
                        className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
                        style={{
                          background: active ? 'rgba(214, 166, 177, 0.2)' : 'var(--bg-input)',
                          color: active ? 'var(--accent-blush)' : 'var(--text-secondary)',
                          border: active
                            ? '1px solid var(--accent-blush)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <FieldLabel>Available Exercise Equipment</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  {EQUIPMENT_PRESETS.map((item) => {
                    const active = equipment.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleEquipment(item)}
                        className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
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
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-heading text-xl font-semibold">Personal Intentions & Reminders</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Keep a few gentle anchors in view — never obligations.
                </p>
              </div>

              <div>
                <FieldLabel htmlFor="onb-goal">Add a Personal Goal</FieldLabel>
                <div className="flex gap-2">
                  <Input
                    id="onb-goal"
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addGoal();
                      }
                    }}
                    placeholder="e.g., Read 15 pages before sleep"
                  />
                  <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={addGoal}>
                    Add
                  </Button>
                </div>
                {goals.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {goals.map((goal, idx) => (
                      <li
                        key={`${goal}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm"
                        style={{
                          background: 'var(--bg-input)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <span>{goal}</span>
                        <button
                          type="button"
                          onClick={() => setGoals((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Remove goal"
                          className="cursor-pointer opacity-70 hover:opacity-100"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2.5">
                <Toggle
                  checked={remindersEnabled}
                  onChange={setRemindersEnabled}
                  label="Enable Gentle Local Reminders"
                  description="Shows in-app reminders for your Daily Constellation and chosen routines."
                />
                {remindersEnabled && (
                  <div className="max-w-xs">
                    <FieldLabel htmlFor="onb-aff-time">Daily Constellation Time</FieldLabel>
                    <Input
                      id="onb-aff-time"
                      type="time"
                      value={affirmationTime}
                      onChange={(e) => setAffirmationTime(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div
            className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button
                  variant="secondary"
                  icon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setStep((s) => s - 1)}
                >
                  Back
                </Button>
              )}
              <button
                type="button"
                onClick={() => finishOnboarding(true)}
                disabled={saving}
                className="cursor-pointer px-2 py-1 text-xs underline-offset-4 hover:underline"
                style={{ color: 'var(--text-muted)' }}
              >
                Skip setup
              </button>
            </div>

            {step < steps.length - 1 ? (
              <Button
                variant="primary"
                onClick={() => setStep((s) => s + 1)}
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                disabled={saving}
                onClick={() => finishOnboarding(false)}
                icon={<Sparkles className="h-4 w-4" />}
              >
                Enter The Observatory
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
