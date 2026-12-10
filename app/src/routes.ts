export type SettingsSection = 'appearance' | 'hdmi' | 'clock' | 'system';

/** Where an app's menu was opened from. */
export type AppMenuOrigin = 'home' | 'apps';

/** Where an input's menu was opened from. */
export type SourceMenuOrigin = 'home' | 'settings';

export type Route =
  | { name: 'home' }
  | { name: 'apps' }
  | { name: 'settings'; section: SettingsSection }
  | { name: 'overlay'; sourceId: string }
  | { name: 'city' }
  | { name: 'app-menu'; appId: string; from: AppMenuOrigin }
  | { name: 'source-menu'; sourceId: string; from: SourceMenuOrigin }
  | { name: 'source-name'; sourceId: string; from: SourceMenuOrigin };

export const HOME: Route = { name: 'home' };

/** Where Back goes, or null to leave the app. */
export function parentOf(route: Route): Route | null {
  switch (route.name) {
    case 'home':
      return null;
    case 'city':
      return { name: 'settings', section: 'clock' };
    case 'app-menu':
      return { name: route.from };
    case 'source-menu':
      return route.from === 'home' ? HOME : { name: 'settings', section: 'hdmi' };
    case 'source-name':
      return { ...route, name: 'source-menu' };
    default:
      return HOME;
  }
}
