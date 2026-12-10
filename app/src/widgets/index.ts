import type { House } from '../services/home-assistant/house';
import type { WidgetCatalog } from '../layouts/Layout';
import { Clock } from './Clock';
import { HouseStatus, HouseSummary, Scenes } from './house';
import { KeyHints } from './KeyHints';
import { LauncherGrid } from './LauncherGrid';
import { LauncherRow } from './LauncherRow';
import { Weather } from './Weather';

export function createWidgets(
  house: House | null,
  hasHome: boolean,
  hasWeather: boolean,
): WidgetCatalog {
  return {
    clock: { component: Clock },
    weather: { component: Weather, isVisible: () => hasWeather },
    'ha.status': { component: HouseStatus, isVisible: () => hasHome },
    'house.summary': {
      component: HouseSummary,
      isVisible: () => !!house && house.entities.length > 0,
    },
    scenes: { component: Scenes, isVisible: () => !!house && house.scenes.length > 0 },
    'launcher.row': { component: LauncherRow },
    'launcher.grid': { component: LauncherGrid },
    keyhints: { component: KeyHints },
  };
}
