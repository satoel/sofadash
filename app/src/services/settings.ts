import { defaultTheme } from '../themes';
import type { Dock } from './dock';
import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';
import type { City } from './weather-api';

export interface ThemeChoices {
  /** The theme in use. */
  id: string;
  /** Values picked for the settings of each theme, by theme id and setting id. */
  options: Record<string, Record<string, string>>;
}

export interface Settings {
  configVersion: 1;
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
}

type Section = Exclude<keyof Settings, 'configVersion'>;

export const DEFAULT_SETTINGS: Settings = {
  configVersion: 1,
  hdmi: {
    openMode: 'overlay',
    livePreview: true,
    floating: true,
    sound: 'focus',
    names: {},
    hidden: [],
  },
  dock: { pinned: null, hidden: [] },
  clock: { format: '24h' },
  weather: { enabled: true, unit: 'celsius', city: null },
  theme: { id: defaultTheme.manifest.id, options: {} },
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

export function createSettings(): SettingsService {
  const stored = readJson<StoredSettings | null>('settings', null) || {};
  const store = createStore<Settings>({
    configVersion: 1,
    hdmi: readHdmi(stored.hdmi),
    dock: { ...DEFAULT_SETTINGS.dock, ...stored.dock },
    clock: { ...DEFAULT_SETTINGS.clock, ...stored.clock },
    weather: { ...DEFAULT_SETTINGS.weather, ...stored.weather },
    theme: { ...DEFAULT_SETTINGS.theme, ...stored.theme },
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
