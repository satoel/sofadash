import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { AppsService } from './services/apps';
import type { HdmiService } from './services/hdmi';
import type { House } from './services/house';
import type { SettingsService } from './services/settings';
import type { WeatherService } from './services/weather';

export type SettingsSection = 'hdmi' | 'clock';

/** Where an input's menu was opened from. */
export type SourceMenuOrigin = 'home' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'apps' }
  | { name: 'settings'; section: SettingsSection }
  | { name: 'city' }
  | { name: 'app-menu'; appId: string; from: 'home' | 'apps' }
  | { name: 'source-menu'; sourceId: string; from: SourceMenuOrigin }
  | { name: 'source-name'; sourceId: string; from: SourceMenuOrigin }
  | { name: 'overlay'; sourceId: string };

export interface AppContextValue {
  apps: AppsService;
  hdmi: HdmiService;
  settings: SettingsService;
  weather: WeatherService;
  house: House | null;
  goTo(route: Route): void;
  openApp(appId: string): void;
  openSource(sourceId: string): void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const app = useContext(AppContext);
  if (!app) throw new Error('AppContext is missing');
  return app;
}
