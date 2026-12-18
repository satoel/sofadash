import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { Route } from './routes';
import type { Services } from './services';

export interface AppContextValue extends Services {
  goTo(route: Route): void;
  openApp(appId: string): void;
  /** As the settings say, or in direct mode. */
  openSource(sourceId: string, isDirect?: boolean): void;
  showScreensaver(): void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const app = useContext(AppContext);
  if (!app) throw new Error('AppContext is missing');
  return app;
}
