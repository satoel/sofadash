import type { Dock } from './dock';
import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';
import type { City } from './weather-api';

export interface Settings {
  configVersion: 1;
  hdmi: {
    openMode: 'overlay' | 'direct';
    livePreview: boolean;
    soundOnFocus: boolean;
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
}

type Section = Exclude<keyof Settings, 'configVersion'>;

export const DEFAULT_SETTINGS: Settings = {
  configVersion: 1,
  hdmi: { openMode: 'overlay', livePreview: true, soundOnFocus: true, names: {}, hidden: [] },
  dock: { pinned: null, hidden: [] },
  clock: { format: '24h' },
  weather: { enabled: true, unit: 'celsius', city: null },
};

export interface SettingsService extends Pick<Store<Settings>, 'get' | 'subscribe' | 'set'> {
  update<S extends Section>(section: S, change: Partial<Settings[S]>): void;
}

export function createSettings(): SettingsService {
  const stored = readJson<Partial<Settings> | null>('settings', null) || {};
  const store = createStore<Settings>({
    configVersion: 1,
    hdmi: { ...DEFAULT_SETTINGS.hdmi, ...stored.hdmi },
    dock: { ...DEFAULT_SETTINGS.dock, ...stored.dock },
    clock: { ...DEFAULT_SETTINGS.clock, ...stored.clock },
    weather: { ...DEFAULT_SETTINGS.weather, ...stored.weather },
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
