import type { House } from '../services/house';
import type { WidgetCatalog } from '../layouts/Layout';
import { Clock } from './Clock';
import { HouseStatus, HouseSummary, Scenes } from './house';
import { KeyHints } from './KeyHints';
import { LauncherGrid } from './LauncherGrid';
import { LauncherRow } from './LauncherRow';
import { Weather } from './Weather';

export function createWidgets(house: House | null, hasWeather: boolean): WidgetCatalog {
  const isVisible = () => house !== null;
  return {
    clock: { component: Clock },
    weather: { component: Weather, isVisible: () => hasWeather },
    'ha.status': { component: HouseStatus, isVisible },
    'house.summary': { component: HouseSummary, isVisible },
    scenes: { component: Scenes, isVisible },
    'launcher.row': { component: LauncherRow },
    'launcher.grid': { component: LauncherGrid },
    keyhints: { component: KeyHints },
  };
}
