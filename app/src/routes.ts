import { isRoomTile } from './services/home-assistant/rooms';
import type { Interruption } from './services/interruptions';
import type { MediaItem } from './services/jellyfin/api';
import type { ColorKey } from './services/shortcuts';

export type SettingsSection =
  | 'appearance'
  | 'hdmi'
  | 'house'
  | 'jellyfin'
  | 'moonlight'
  | 'notifications'
  | 'modules'
  | 'clock'
  | 'screensaver'
  | 'keys'
  | 'screens'
  | 'system';

/** Where an app's menu was opened from. */
export type AppMenuOrigin = 'home' | 'apps';

/** Where an input's menu was opened from. */
export type SourceMenuOrigin = 'home' | 'settings';

/** The first steps, in order. */
export const SETUP_STEPS = [
  'language',
  'city',
  'clock',
  'theme',
  'layout',
  'inputs',
  'house',
] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

export type Route =
  | { name: 'home' }
  | { name: 'apps' }
  | { name: 'settings'; section: SettingsSection }
  | { name: 'overlay'; sourceId: string }
  | { name: 'city' }
  | { name: 'link'; from: 'settings' | 'setup' }
  | { name: 'sign-in'; from: 'settings' | 'setup' }
  | { name: 'house' }
  | { name: 'house-tile'; tileId: string }
  | { name: 'camera'; entityId: string; tileId: string; from: 'home' | 'house' | 'house-tile' }
  /** A camera that a notification was about. */
  | { name: 'doorbell-camera'; entityId: string; back: Route }
  | { name: 'doorbell'; pick: 'doorbell' | 'doorbellCamera' | 'alarm' }
  | { name: 'reset' }
  | { name: 'house-editor' }
  | { name: 'house-edit-tile'; tileId: string }
  | { name: 'house-tile-name'; tileId: string }
  | { name: 'house-picker'; tileId: string | null }
  | { name: 'house-order'; pick: 'scenes' | 'rooms' }
  | { name: 'app-icon'; appId: string; from: AppMenuOrigin }
  | { name: 'setup'; step: SetupStep }
  | { name: 'color-key'; color: ColorKey }
  | { name: 'app-menu'; appId: string; from: AppMenuOrigin }
  | { name: 'source-menu'; sourceId: string; from: SourceMenuOrigin }
  | { name: 'source-name'; sourceId: string; from: SourceMenuOrigin }
  | { name: 'jellyfin' }
  | { name: 'jellyfin-sign-in'; method: 'password' | 'quick' }
  | { name: 'player'; item: MediaItem; from: 'home' | 'jellyfin' }
  | { name: 'games' }
  | { name: 'moonlight-setup' }
  | { name: 'moonlight-wake' }
  /** What brought the app back from an input in direct mode. */
  | ({ name: 'interruption' } & Interruption)
  /** With `update`, looks for a newer version of that installed theme. */
  | { name: 'theme-install'; update?: string }
  /** A screen of the user's own (ADR-017). */
  | { name: 'page'; id: string }
  | { name: 'screen-menu'; id: string }
  | { name: 'screen-name'; id: string };

export const HOME: Route = { name: 'home' };

/** Where Back goes, or null to leave the app. */
export function parentOf(route: Route): Route | null {
  switch (route.name) {
    case 'home':
      return null;
    case 'city':
      return { name: 'settings', section: 'clock' };
    case 'setup': {
      const previous = SETUP_STEPS[SETUP_STEPS.indexOf(route.step) - 1];
      return previous ? { name: 'setup', step: previous } : null;
    }
    case 'link':
    case 'sign-in':
      return route.from === 'setup'
        ? { name: 'setup', step: 'house' }
        : { name: 'settings', section: 'house' };
    case 'camera':
      return route.from === 'house-tile'
        ? { name: 'house-tile', tileId: route.tileId }
        : { name: route.from };
    case 'house-tile':
      return isRoomTile(route.tileId) ? { name: 'house' } : HOME;
    case 'doorbell-camera':
      return route.back;
    case 'doorbell':
      return { name: 'settings', section: 'notifications' };
    case 'reset':
      return { name: 'settings', section: 'system' };
    case 'house-editor':
    case 'house-order':
      return { name: 'settings', section: 'house' };
    case 'house-edit-tile':
      return { name: 'house-editor' };
    case 'house-tile-name':
      return { name: 'house-edit-tile', tileId: route.tileId };
    case 'house-picker':
      return route.tileId === null
        ? { name: 'house-editor' }
        : { name: 'house-edit-tile', tileId: route.tileId };
    case 'app-icon':
      return { ...route, name: 'app-menu' };
    case 'color-key':
      return { name: 'settings', section: 'keys' };
    case 'app-menu':
      return { name: route.from };
    case 'source-menu':
      return route.from === 'home' ? HOME : { name: 'settings', section: 'hdmi' };
    case 'source-name':
      return { ...route, name: 'source-menu' };
    case 'jellyfin-sign-in':
      return { name: 'settings', section: 'jellyfin' };
    case 'player':
      return { name: route.from };
    case 'theme-install':
      return { name: 'settings', section: 'appearance' };
    case 'moonlight-setup':
    case 'moonlight-wake':
      return { name: 'settings', section: 'moonlight' };
    case 'screen-menu':
      return { name: 'settings', section: 'screens' };
    case 'screen-name':
      return { ...route, name: 'screen-menu' };
    default:
      return HOME;
  }
}
