import type { CompanionPreferences, RealmId } from '../types/models';

export interface DesktopCursorPayload {
  screenX: number;
  screenY: number;
  windowX: number;
  windowY: number;
  windowWidth: number;
  windowHeight: number;
}

export interface DesktopDisplayInfo {
  id: number;
  label: string;
  width: number;
  height: number;
  primary: boolean;
}

export interface DesktopStateSnapshot {
  x?: number;
  y?: number;
  sizeScale: number;
  visible: boolean;
  alwaysOnTop: boolean;
  openAtLogin: boolean;
  startMinimised: boolean;
  preferredMonitorId?: number;
  isProduction: boolean;
}

export interface OraculumDesktopApi {
  isDesktop: true;
  platform: string;
  setIgnoreMouseEvents: (ignore: boolean, forward?: boolean) => void;
  moveWindowBy: (dx: number, dy: number, persist?: boolean) => void;
  setWindowPosition: (x: number, y: number, persist?: boolean) => Promise<{ x: number; y: number }>;
  getWindowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>;
  getWorkArea: () => Promise<{
    workArea: { x: number; y: number; width: number; height: number };
    restingX: number;
    restingY: number;
  }>;
  resetPosition: (corner?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left') => Promise<{ x: number; y: number }>;
  getDisplays: () => Promise<DesktopDisplayInfo[]>;
  moveToMonitor: (displayId: number) => Promise<{ x: number; y: number }>;
  setWindowSizeScale: (scale: number) => void;
  setAlwaysOnTop: (enabled: boolean) => void;
  setVisible: (visible: boolean) => void;
  setLoginItem: (openAtLogin: boolean) => void;
  openMainWindow: (route?: string) => void;
  quitApp: () => void;
  getDesktopState: () => Promise<DesktopStateSnapshot>;
  saveDesktopPrefs: (patch: Partial<DesktopStateSnapshot>) => void;
  onCursorUpdate: (cb: (payload: DesktopCursorPayload) => void) => () => void;
  onTrayCommand: (cb: (cmd: 'toggle-visible' | 'summon-star' | 'reset-position') => void) => () => void;
}

declare global {
  interface Window {
    oraculumDesktop?: OraculumDesktopApi;
  }
}

export type CompanionCelebrationKind =
  | 'task-completed'
  | 'workout-completed'
  | 'savings-goal-completed'
  | 'level-up'
  | 'achievement-unlocked';

export type CompanionBridgeMessage =
  | { type: 'realm'; realm: RealmId; isQuietWorkSession: boolean }
  | { type: 'celebrate'; kind: CompanionCelebrationKind; label?: string }
  | { type: 'settings'; prefs: CompanionPreferences }
  | { type: 'command'; command: 'summon-star' | 'toggle-visible' | 'reset-position' };

const CHANNEL_NAME = 'oraculum_companion_v1';
const LOCAL_EVENT_NAME = 'oraculum:companion-event';

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

export function isDesktopShell(): boolean {
  return typeof window !== 'undefined' && Boolean(window.oraculumDesktop?.isDesktop);
}

function emit(msg: CompanionBridgeMessage): void {
  if (typeof window === 'undefined') return;
  try {
    getChannel()?.postMessage(msg);
  } catch {
    // Ignore channel errors
  }
  try {
    window.dispatchEvent(new CustomEvent<CompanionBridgeMessage>(LOCAL_EVENT_NAME, { detail: msg }));
  } catch {
    // Ignore event errors
  }
}

export function broadcastRealmState(realm: RealmId, isQuietWorkSession: boolean): void {
  emit({ type: 'realm', realm, isQuietWorkSession });
}

export function broadcastCelebration(kind: CompanionCelebrationKind, label?: string): void {
  emit({ type: 'celebrate', kind, label });
}

export function broadcastCompanionSettings(prefs: CompanionPreferences): void {
  emit({ type: 'settings', prefs });
}

export function broadcastCompanionCommand(
  command: 'summon-star' | 'toggle-visible' | 'reset-position'
): void {
  emit({ type: 'command', command });
}

export function subscribeCompanionEvents(cb: (msg: CompanionBridgeMessage) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onLocal = (e: Event) => {
    const detail = (e as CustomEvent<CompanionBridgeMessage>).detail;
    if (detail) cb(detail);
  };
  const ch = getChannel();
  const onMsg = (e: MessageEvent<CompanionBridgeMessage>) => {
    if (e.data) cb(e.data);
  };
  window.addEventListener(LOCAL_EVENT_NAME, onLocal);
  ch?.addEventListener('message', onMsg);
  return () => {
    window.removeEventListener(LOCAL_EVENT_NAME, onLocal);
    ch?.removeEventListener('message', onMsg);
  };
}
