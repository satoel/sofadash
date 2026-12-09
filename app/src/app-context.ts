import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { AppsService } from './services/apps';
import type { HdmiService } from './services/hdmi';
import type { House } from './services/house';
import type { SettingsService } from './services/settings';

export type Route =
  | { name: 'home' }
  | { name: 'apps' }
  | { name: 'settings' }
  | { name: 'overlay'; sourceId: string };

export interface AppContextValue {
  apps: AppsService;
  hdmi: HdmiService;
  settings: SettingsService;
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
