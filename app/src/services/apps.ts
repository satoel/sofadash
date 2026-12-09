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

/** Shown on the home row, most wanted first, until the dock can be edited (0.3). */
const PINNED = [
  /moonlight/i,
  /tizentube/i,
  /tizenbrew/i,
  /jellyfin/i,
  /youtube/i,
  /netflix/i,
  /prime video/i,
  /disney/i,
  /spotify/i,
];

export function isUserApp({ id, name, show }: AppInfo): boolean {
  if (!show || !name || name === APP_NAME) return false;
  if (BACKGROUND.test(id) || BACKGROUND.test(name) || SYSTEM_APP.test(id)) return false;
  return !SYSTEM_PREFIX.test(id) || USER_APP_NAME.test(name);
}

export function pickPinned(apps: ReadonlyArray<AppInfo>, max: number): AppInfo[] {
  const picked: AppInfo[] = [];
  for (const pattern of PINNED) {
    for (const app of apps) {
      if (pattern.test(app.name) && picked.indexOf(app) < 0) picked.push(app);
    }
  }
  return picked.slice(0, max);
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
