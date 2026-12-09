import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';

export interface HdmiSettings {
  openMode: 'overlay' | 'direct';
  livePreview: boolean;
  soundOnFocus: boolean;
}

export interface Settings {
  configVersion: 1;
  hdmi: HdmiSettings;
}

export const DEFAULT_SETTINGS: Settings = {
  configVersion: 1,
  hdmi: { openMode: 'overlay', livePreview: true, soundOnFocus: true },
};

export interface SettingsService extends Pick<Store<Settings>, 'get' | 'subscribe' | 'set'> {
  updateHdmi(change: Partial<HdmiSettings>): void;
}

export function createSettings(): SettingsService {
  const stored = readJson<Partial<Settings> | null>('settings', null);
  const hdmi = { ...DEFAULT_SETTINGS.hdmi, ...(stored && stored.hdmi) };
  const store = createStore<Settings>({ configVersion: 1, hdmi });
  store.subscribe(() => writeJson('settings', store.get()));
  return {
    ...store,
    updateHdmi: (change) => store.set({ ...store.get(), hdmi: { ...store.get().hdmi, ...change } }),
  };
}
