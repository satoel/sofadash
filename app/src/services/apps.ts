import { APP_NAME } from '../brand';
import type { AppInfo, PlatformAdapter, TizenBrewModule } from '../platform';
import { DEFAULT_MODULES, isModuleId, moduleAsApp, moduleId, TIZENBREW_ID } from './modules';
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
  /** Installed apps and, if TizenBrew is one of them, its modules. */
  store: Store<AppInfo[]>;
  refresh(): Promise<void>;
  /** Asks TizenBrew which modules it has. Only when the user wants to. */
  findModules(): Promise<void>;
  launch(appId: string): Promise<void>;
}

const byName = (a: AppInfo, b: AppInfo) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());

export function createApps(platform: PlatformAdapter['apps']): AppsService {
  let installed = readJson<AppInfo[]>('apps', []);
  let modules = readJson<TizenBrewModule[]>('modules', DEFAULT_MODULES);

  function everything(): AppInfo[] {
    const hasTizenBrew = installed.some(({ id }) => id === TIZENBREW_ID);
    return hasTizenBrew ? installed.concat(modules.map(moduleAsApp)).sort(byName) : installed;
  }

  const store = createStore(everything());
  return {
    store,
    async refresh() {
      const apps = (await platform.list()).filter(isUserApp).sort(byName);
      if (JSON.stringify(apps) === JSON.stringify(installed)) return;
      installed = apps;
      store.set(everything());
      writeJson('apps', apps);
    },
    async findModules() {
      modules = await platform.listModules();
      store.set(everything());
      writeJson('modules', modules);
    },
    async launch(appId) {
      if (!isModuleId(appId)) return platform.launch(appId);
      const module = modules.filter((candidate) => moduleId(candidate) === appId)[0];
      try {
        if (!module) throw new Error(`Unknown module ${appId}`);
        await platform.launchModule(module, TIZENBREW_ID);
      } catch (error) {
        console.error('Could not open the module, opening TizenBrew instead', error);
        await platform.launch(TIZENBREW_ID);
      }
    },
  };
}
