import { useEffect, useMemo, useState } from 'react';
import {
  Cat,
  Monitor,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  broadcastCompanionCommand,
  broadcastCompanionSettings,
  isDesktopShell,
  type DesktopDisplayInfo,
} from '../../data/companionBridge';
import {
  markCompanionAudioGesture,
  playChirp,
  playMeow,
  playNotificationChime,
  playPurr,
  playStarChime,
} from '../../data/companionSounds';
import {
  computePhysicalSizePx,
  MAX_SIZE_SCALE,
  MIN_SIZE_SCALE,
} from '../../data/companionStateMachine';
import { buildDefaultCompanionPreferences } from '../../data/seed';
import type {
  CompanionDefaultPosition,
  CompanionDoubleClickAction,
  CompanionPreferences,
  UserSettings,
} from '../../types/models';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FieldLabel, Select, Toggle } from '../ui/FormFields';

export function CompanionSettingsSection({
  settings,
  onSave,
  onOpenNotificationsTab,
  showToast,
}: {
  settings: UserSettings;
  onSave: (patch: Partial<UserSettings>) => Promise<void>;
  onOpenNotificationsTab: () => void;
  showToast: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}) {
  const defaults = useMemo(() => buildDefaultCompanionPreferences(), []);
  const initial: CompanionPreferences = useMemo(
    () => ({
      ...defaults,
      ...(settings.companion ?? {}),
      sound: { ...defaults.sound, ...(settings.companion?.sound ?? {}) },
      desktop: { ...defaults.desktop, ...(settings.companion?.desktop ?? {}) },
    }),
    [defaults, settings.companion]
  );

  const [draft, setDraft] = useState<CompanionPreferences>(initial);
  const [displays, setDisplays] = useState<DesktopDisplayInfo[]>([]);
  const desktopAvailable = isDesktopShell();
  const dims = computePhysicalSizePx(
    draft.sizeScale,
    typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  );

  useEffect(() => {
    if (desktopAvailable && window.oraculumDesktop?.getDisplays) {
      void window.oraculumDesktop.getDisplays().then(setDisplays).catch(() => {});
    }
  }, [desktopAvailable]);

  const persist = async (next: CompanionPreferences, message?: string) => {
    const clean: CompanionPreferences = {
      ...next,
      cursorTracking: false,
      followCursorMovement: false,
      allowWandering: false,
    };
    setDraft(clean);
    await onSave({
      companion: clean,
      notifications: {
        ...settings.notifications,
        catCompanionEnabled: clean.visible,
      },
    });
    broadcastCompanionSettings(clean);
    if (window.oraculumDesktop) {
      window.oraculumDesktop.setWindowSizeScale(clean.sizeScale);
      window.oraculumDesktop.setAlwaysOnTop(clean.alwaysOnTop);
      window.oraculumDesktop.setVisible(clean.visible);
      window.oraculumDesktop.setLoginItem(clean.desktop.startWithWindows);
      window.oraculumDesktop.saveDesktopPrefs({
        sizeScale: clean.sizeScale,
        visible: clean.visible,
        alwaysOnTop: clean.alwaysOnTop,
        openAtLogin: clean.desktop.startWithWindows,
        startMinimised: clean.desktop.startMinimised,
        preferredMonitorId: clean.desktop.preferredMonitorId,
      });
    }
    if (message) showToast(message, 'success');
  };

  return (
    <div className="space-y-6">
      {/* 1. Companion & Appearance */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Cat className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="font-heading text-xl font-semibold">Companion & Appearance</h3>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              30 curated HD transparent frames of your canonical cat in its midnight-blue celestial hoodie (hood always up). Stays calmly seated and moves only for real ORACULUM notifications, dragging, or Play Mode.
            </p>
          </div>
          <Badge tone="starlight">Shortcut: Alt + Shift + C</Badge>
        </div>

        <Toggle
          checked={draft.visible && (settings.notifications.catCompanionEnabled ?? true)}
          onChange={(visible) =>
            void persist({ ...draft, visible }, visible ? 'Companion shown.' : 'Companion hidden.')
          }
          label="Show Companion"
          description="Hide or show anytime without closing ORACULUM."
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <FieldLabel htmlFor="comp-size">
              Companion Size (approx. {dims.approxCm.toFixed(1)} cm tall)
            </FieldLabel>
            <span style={{ color: 'var(--accent-primary)' }}>
              {Math.round(draft.sizeScale * 100)}% ({dims.catHeightPx} DIPs)
            </span>
          </div>
          <input
            id="comp-size"
            type="range"
            min={MIN_SIZE_SCALE}
            max={MAX_SIZE_SCALE}
            step={0.05}
            value={draft.sizeScale}
            onChange={(e) => void persist({ ...draft, sizeScale: Number(e.target.value) })}
            className="w-full cursor-pointer accent-[#F4DB69]"
          />
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Default 100% targets ~4.0 cm physical height at standard Windows display scaling.
          </p>
        </div>

        <Toggle
          checked={Boolean(settings.reducedMotion)}
          onChange={(reducedMotion) => {
            void onSave({ reducedMotion });
            showToast(
              reducedMotion ? 'Reduced motion enabled.' : 'Standard animations restored.',
              'info'
            );
          }}
          label="Reduced Motion"
          description="Keeps the cat calm and still without walking or frame loops."
        />
      </Card>

      {/* 2. Desktop Position & Window */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            <h3 className="font-heading text-xl font-semibold">Desktop Position & Window</h3>
          </div>
          <Badge tone={desktopAvailable ? 'starlight' : 'neutral'}>
            {desktopAvailable ? 'Desktop Window Active' : 'Browser Preview'}
          </Badge>
        </div>

        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {desktopAvailable
            ? 'Running inside ORACULUM’s transparent click-through Windows desktop window.'
            : 'For the independent floating Windows desktop pet, run `npm run desktop` or launch `release/win-unpacked/ORACULUM.exe`.'}
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="comp-pos">Default Resting Corner</FieldLabel>
            <Select
              id="comp-pos"
              value={draft.defaultPosition ?? 'bottom-right'}
              onChange={(e) =>
                void persist(
                  { ...draft, defaultPosition: e.target.value as CompanionDefaultPosition },
                  'Default resting corner updated.'
                )
              }
            >
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-right">Top Right</option>
              <option value="top-left">Top Left</option>
            </Select>
          </div>

          {desktopAvailable && displays.length > 0 && (
            <div>
              <FieldLabel htmlFor="comp-monitor">Monitor Selection</FieldLabel>
              <Select
                id="comp-monitor"
                value={String(draft.desktop.preferredMonitorId ?? displays[0].id)}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  void persist({
                    ...draft,
                    desktop: { ...draft.desktop, preferredMonitorId: id },
                  });
                  void window.oraculumDesktop?.moveToMonitor(id);
                }}
              >
                {displays.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.label} ({d.width}×{d.height}){d.primary ? ' · Primary' : ''}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            checked={draft.alwaysOnTop}
            onChange={(alwaysOnTop) => void persist({ ...draft, alwaysOnTop })}
            label="Always on Top"
            description="Keeps the desktop pet floating above other windows."
          />
          <Toggle
            checked={draft.desktop.startWithWindows}
            onChange={(startWithWindows) =>
              void persist({ ...draft, desktop: { ...draft.desktop, startWithWindows } })
            }
            label="Start with Windows"
            description="Launch automatically when signing in (desktop app)."
          />
          <Toggle
            checked={draft.desktop.startMinimised}
            onChange={(startMinimised) =>
              void persist({ ...draft, desktop: { ...draft.desktop, startMinimised } })
            }
            label="Start Minimised to Tray"
            description="Opens directly with the floating companion and tray icon."
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => {
              broadcastCompanionCommand('reset-position');
              showToast('Companion position reset.', 'info');
            }}
          >
            Reset Position
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void persist(defaults, 'Companion settings restored to defaults.')}
          >
            Restore Defaults
          </Button>
          {desktopAvailable && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => window.oraculumDesktop?.quitApp()}
            >
              Exit Desktop App
            </Button>
          )}
        </div>
      </Card>

      {/* 3. Interactions (deliberate only) */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <h3 className="font-heading text-xl font-semibold">Interactions</h3>

        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            checked={draft.pettingEnabled}
            onChange={(pettingEnabled) =>
              void persist({ ...draft, pettingEnabled, boopEnabled: pettingEnabled })
            }
            label="Petting & Nose Boop"
            description="Stroke the head for purring, or tap the nose for a gentle chirp."
          />
          <Toggle
            checked={draft.starChasingEnabled}
            onChange={(starChasingEnabled) => void persist({ ...draft, starChasingEnabled })}
            label="Play Mode (Star Toy)"
            description="Only activates when you choose Play with Star Toy."
          />
          <Toggle
            checked={draft.realmActivitiesEnabled}
            onChange={(realmActivitiesEnabled) => void persist({ ...draft, realmActivitiesEnabled })}
            label="Subtle Realm Activities"
            description="Occasional miniature prop when switching realms or celebrating events."
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div className="min-w-[240px]">
            <FieldLabel htmlFor="comp-dblclick">Double-Click Action</FieldLabel>
            <Select
              id="comp-dblclick"
              value={draft.doubleClickAction}
              onChange={(e) =>
                void persist({
                  ...draft,
                  doubleClickAction: e.target.value as CompanionDoubleClickAction,
                })
              }
            >
              <option value="open-oraculum">Open ORACULUM</option>
              <option value="toggle-star">Play with Star Toy</option>
              <option value="none">Do nothing</option>
            </Select>
          </div>
          {draft.starChasingEnabled && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={() => broadcastCompanionCommand('summon-star')}
            >
              Play with Star Toy
            </Button>
          )}
        </div>
      </Card>

      {/* 4. Sounds & Quiet Hours */}
      <Card variant="midnight" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {draft.sound.muted ? (
              <VolumeX className="h-4 w-4" style={{ color: 'var(--accent-blush)' }} />
            ) : (
              <Volume2 className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            )}
            <h3 className="font-heading text-xl font-semibold">Sounds & Quiet Hours</h3>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={onOpenNotificationsTab}>
            Edit Quiet Hours
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            checked={draft.sound.muted}
            onChange={(muted) => void persist({ ...draft, sound: { ...draft.sound, muted } })}
            label="Mute All Sounds"
            description="Keep the companion completely silent."
          />
          <Toggle
            checked={draft.sound.muteWhileWorking}
            onChange={(muteWhileWorking) =>
              void persist({ ...draft, sound: { ...draft.sound, muteWhileWorking } })
            }
            label="Silence While Studying / Writing"
            description="Stays quiet during active Academy timers & Scriptorium."
          />
        </div>

        <div className="max-w-sm space-y-1">
          <div className="flex justify-between text-xs">
            <span style={{ color: 'var(--text-secondary)' }}>Master Volume</span>
            <span style={{ color: 'var(--accent-primary)' }}>
              {Math.round((draft.sound.masterVolume ?? 0.4) * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={draft.sound.masterVolume ?? 0.4}
            onChange={(e) =>
              void persist({
                ...draft,
                sound: { ...draft.sound, masterVolume: Number(e.target.value) },
              })
            }
            className="w-full cursor-pointer accent-[#F4DB69]"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="button" variant="secondary" size="sm" onClick={() => { markCompanionAudioGesture(); playPurr(draft.sound, { forcePreview: true }); }}>
            Preview Purr
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => { markCompanionAudioGesture(); playMeow(draft.sound, { forcePreview: true }); }}>
            Preview Meow
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => { markCompanionAudioGesture(); playChirp(draft.sound, { forcePreview: true }); }}>
            Preview Chirp
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => { markCompanionAudioGesture(); playNotificationChime(draft.sound, { forcePreview: true }); }}>
            Preview Notification
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => { markCompanionAudioGesture(); playStarChime(draft.sound, { forcePreview: true }); }}>
            Preview Sparkle
          </Button>
        </div>
      </Card>
    </div>
  );
}
