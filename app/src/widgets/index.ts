import type { House } from '../services/house';
import type { WidgetCatalog } from '../themes/Layout';
import { Clock } from './Clock';
import { HouseStatus, HouseSummary, Scenes, Weather } from './house';
import { KeyHints } from './KeyHints';
import { LauncherRow } from './LauncherRow';

export function createWidgets(house: House | null): WidgetCatalog {
  const isVisible = () => house !== null;
  return {
    clock: { component: Clock },
    weather: { component: Weather, isVisible },
    'ha.status': { component: HouseStatus, isVisible },
    'house.summary': { component: HouseSummary, isVisible },
    scenes: { component: Scenes, isVisible },
    'launcher.row': { component: LauncherRow },
    keyhints: { component: KeyHints },
  };
}
