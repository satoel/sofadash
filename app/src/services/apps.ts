import { APP_NAME } from '../brand';
import type { AppInfo, PlatformAdapter } from '../platform';
import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';

// Filter documented in docs/platform-notes.md.
const SYSTEM_PREFIX = /^(org\.tizen\.|com\.samsung\.|adplatform\.|org\.volt\.)/i;
const SYSTEM_APP =
  /^(ZODRT12q2l\.WebAccountExtension|aQjWjLsPaO\.MultiScreenWebLauncher|30IKH0OX8U\.)/;
const USER_APP_NAME =
  /netflix|youtube|\binternet\b|prime video|disney|spotify|smartthings|\bmax\b|plex|twitch|apple tv|galer/i;
const BACKGROUND = /service$/i;

export function isUserApp({ id, name, show }: AppInfo): boolean {
  if (!show || !name || name === APP_NAME) return false;
  if (BACKGROUND.test(id) || BACKGROUND.test(name) || SYSTEM_APP.test(id)) return false;
  return !SYSTEM_PREFIX.test(id) || USER_APP_NAME.test(name);
}

export interface AppsService {
  store: Store<AppInfo[]>;
  refresh(): Promise<void>;
  launch(appId: string): Promise<void>;
}

export function createApps(platform: PlatformAdapter['apps']): AppsService {
  const store = createStore(readJson<AppInfo[]>('apps', []));
  return {
    store,
    async refresh() {
      const apps = (await platform.list())
        .filter(isUserApp)
        .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
      if (JSON.stringify(apps) === JSON.stringify(store.get())) return;
      store.set(apps);
      writeJson('apps', apps);
    },
    launch: (appId) => platform.launch(appId),
  };
}
