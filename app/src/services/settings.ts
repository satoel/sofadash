import { type Language, preferredLanguage } from '../i18n';
import { defaultLayout } from '../layouts';
import { defaultTheme } from '../themes';
import type { ScreensChoices } from '../navigation/pages';
import type { Tile } from './home-assistant/tiles';
import type { Dock } from './dock';
import type { Look, NotificationSound } from './notifications';
import { type ColorKey, DEFAULT_SHORTCUTS, type Shortcut } from './shortcuts';
import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';
import type { City } from './weather-api';

export interface ThemeChoices {
  /** The theme in use. */
  id: string;
  /** Values picked for the settings of each theme, by theme id and setting id. */
  options: Record<string, Record<string, string>>;
}

/** Something of the house. */
export interface Named {
  id: string;
  name: string;
}

export interface Settings {
  configVersion: 1;
  language: { id: Language };
  /** Whether the user has been through the first steps, or chose not to. */
  setup: { done: boolean };
  hdmi: {
    openMode: 'overlay' | 'direct';
    livePreview: boolean;
    /** Keeps the live preview, in small, on the screens other than the home. */
    floating: boolean;
    /** When the live preview is heard. */
    sound: 'focus' | 'always' | 'never';
    /** By input id. */
    names: Record<string, string>;
    /** Ids of the inputs kept off the home row. */
    hidden: string[];
    /** In direct mode, the doorbell, the alarm and urgent notifications bring the app back. */
    directAlerts: boolean;
  };
  dock: Dock;
  clock: { format: '24h' | '12h' };
  weather: {
    enabled: boolean;
    unit: 'celsius' | 'fahrenheit';
    /** Nothing is requested from the internet until the user picks one. */
    city: City | null;
  };
  theme: ThemeChoices;
  layout: { id: string };
  /** For themes with a moving picture behind. */
  background: { mode: 'animated' | 'still' | 'plain' };
  screensaver: {
    enabled: boolean;
    /** Without touching the remote. */
    minutes: number;
    /** 'theme', or the id of an input. */
    background: string;
    showNotices: boolean;
  };
  notifications: Look & {
    enabled: boolean;
    /** How long they stay. Null until somebody closes them. */
    seconds: number | null;
    sound: NotificationSound;
    /** Those behind Home Assistant's bell, too. */
    showBell: boolean;
    /** What tells that somebody rang, and the camera to show then. */
    doorbell: Named | null;
    doorbellCamera: Named | null;
    alarm: Named | null;
  };
  /** What each color key does on the home. */
  keys: Record<ColorKey, Shortcut>;
  /** The token is kept apart. */
  homeAssistant: {
    enabled: boolean;
    url: string;
    /** What is on the home, in order. Null until the user chooses. */
    tiles: Tile[] | null;
    /** Ids of the scenes on the home, in order. Null for the first ones there are. */
    scenes: string[] | null;
    /** Ids of the areas of the House screen, in order. Null for all of them. */
    rooms: string[] | null;
    showRooms: boolean;
    showTiles: boolean;
    showScenes: boolean;
    showLightsOn: boolean;
    showStatus: boolean;
    /** Lights and doors on the screensaver. */
    showAmbient: boolean;
  };
  /** Optional. The token is kept apart. */
  jellyfin: {
    enabled: boolean;
    url: string;
    /** Who signed in, to show it. */
    userName: string;
    showResume: boolean;
    showLatest: boolean;
    /** In Sofadash's own player, or in Jellyfin's app, which cannot be told what to play. */
    openWith: 'sofadash' | 'app';
  };
  /** Optional. Games of a PC with Sunshine, played with Moonlight. */
  moonlight: {
    enabled: boolean;
    /** Of the PC, as typed. Empty until the user sets it up. */
    host: string;
    /** What Moonlight knows the PC by. */
    serverUid: string;
    /** As the PC calls itself. */
    hostName: string;
    /** As Sunshine listed them. The pictures are kept apart. */
    apps: GameApp[];
    /** What turns the PC on, in Home Assistant. */
    wake: Named | null;
  };
  /** Their order, which ones show, and the user's own (ADR-017). */
  screens: ScreensChoices;
}

/** A game, or anything else that Sunshine streams. */
export interface GameApp {
  /** As Moonlight knows it. Null if it could not be worked out. */
  id: number | null;
  name: string;
}

type Section = Exclude<keyof Settings, 'configVersion'>;

export const DEFAULT_SETTINGS: Settings = {
  configVersion: 1,
  // Every version before there were languages, and first steps, was in Spanish.
  language: { id: 'es' },
  setup: { done: true },
  hdmi: {
    openMode: 'overlay',
    livePreview: true,
    floating: true,
    sound: 'focus',
    names: {},
    hidden: [],
    directAlerts: true,
  },
  dock: { pinned: null, hidden: [] },
  clock: { format: '24h' },
  weather: { enabled: true, unit: 'celsius', city: null },
  theme: { id: defaultTheme.manifest.id, options: {} },
  layout: { id: defaultLayout.id },
  background: { mode: 'animated' },
  screensaver: { enabled: true, minutes: 5, background: 'theme', showNotices: true },
  notifications: {
    enabled: true,
    size: 'm',
    position: 'bottom-right',
    transparency: 30,
    seconds: 10,
    sound: 'ping',
    showBell: true,
    doorbell: null,
    doorbellCamera: null,
    alarm: null,
  },
  keys: DEFAULT_SHORTCUTS,
  homeAssistant: {
    enabled: true,
    url: '',
    tiles: null,
    scenes: null,
    rooms: null,
    showRooms: true,
    showTiles: true,
    showScenes: true,
    showLightsOn: true,
    showStatus: true,
    showAmbient: true,
  },
  jellyfin: {
    enabled: false,
    url: '',
    userName: '',
    showResume: true,
    showLatest: true,
    openWith: 'sofadash',
  },
  moonlight: { enabled: false, host: '', serverUid: '', hostName: '', apps: [], wake: null },
  screens: { order: null, hidden: [], own: [] },
};

export interface SettingsService extends Pick<Store<Settings>, 'get' | 'subscribe' | 'set'> {
  update<S extends Section>(section: S, change: Partial<Settings[S]>): void;
}

/** As written by any version. */
interface StoredSettings extends Partial<Omit<Settings, 'hdmi'>> {
  /** Up to 0.3.1 the sound was only on or off. */
  hdmi?: Partial<Settings['hdmi']> & { soundOnFocus?: boolean };
}

function readHdmi(stored: StoredSettings['hdmi'] = {}): Settings['hdmi'] {
  const { soundOnFocus, ...rest } = stored;
  const sound = soundOnFocus === false ? 'never' : DEFAULT_SETTINGS.hdmi.sound;
  return { ...DEFAULT_SETTINGS.hdmi, sound, ...rest };
}

/** In 0.3.4 the grid was a theme, with the colors that are now Midnight's. */
function readLooks({ theme, layout }: StoredSettings): Pick<Settings, 'theme' | 'layout'> {
  const wasGrid = theme !== undefined && theme.id === 'sofadash.grid';
  return {
    theme: { ...DEFAULT_SETTINGS.theme, ...theme, ...(wasGrid && { id: 'sofadash.midnight' }) },
    layout: { ...DEFAULT_SETTINGS.layout, ...(wasGrid && { id: 'grid' }), ...layout },
  };
}

export function createSettings(): SettingsService {
  const saved = readJson<StoredSettings | null>('settings', null);
  const stored: StoredSettings = saved || {
    language: { id: preferredLanguage() },
    setup: { done: false },
  };
  const store = createStore<Settings>({
    configVersion: 1,
    language: { ...DEFAULT_SETTINGS.language, ...stored.language },
    setup: { ...DEFAULT_SETTINGS.setup, ...stored.setup },
    hdmi: readHdmi(stored.hdmi),
    dock: { ...DEFAULT_SETTINGS.dock, ...stored.dock },
    clock: { ...DEFAULT_SETTINGS.clock, ...stored.clock },
    weather: { ...DEFAULT_SETTINGS.weather, ...stored.weather },
    ...readLooks(stored),
    background: { ...DEFAULT_SETTINGS.background, ...stored.background },
    screensaver: { ...DEFAULT_SETTINGS.screensaver, ...stored.screensaver },
    notifications: { ...DEFAULT_SETTINGS.notifications, ...stored.notifications },
    keys: { ...DEFAULT_SETTINGS.keys, ...stored.keys },
    homeAssistant: { ...DEFAULT_SETTINGS.homeAssistant, ...stored.homeAssistant },
    jellyfin: { ...DEFAULT_SETTINGS.jellyfin, ...stored.jellyfin },
    moonlight: { ...DEFAULT_SETTINGS.moonlight, ...stored.moonlight },
    screens: { ...DEFAULT_SETTINGS.screens, ...stored.screens },
  });
  store.subscribe(() => writeJson('settings', store.get()));
  return {
    ...store,
    update(section, change) {
      const settings = store.get();
      store.set({ ...settings, [section]: { ...settings[section], ...change } });
    },
  };
}

export function resetLooks(settings: SettingsService): void {
  settings.update('theme', { id: DEFAULT_SETTINGS.theme.id });
  settings.update('layout', DEFAULT_SETTINGS.layout);
}
