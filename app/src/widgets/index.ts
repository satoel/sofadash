import type { WidgetCatalog } from '../layouts/Layout';
import type { House } from '../services/home-assistant/house';
import type { Settings } from '../services/settings';
import { Clock } from './Clock';
import { hasCards, hasScenes, HouseStatus, HouseSummary, Scenes } from './house';
import { KeyHints } from './KeyHints';
import { LauncherGrid } from './LauncherGrid';
import { LauncherRow } from './LauncherRow';
import { Weather } from './Weather';

interface What {
  house: House | null;
  choices: Settings['homeAssistant'];
  hasHome: boolean;
  hasWeather: boolean;
}

export function createWidgets({ house, choices, hasHome, hasWeather }: What): WidgetCatalog {
  return {
    clock: { component: Clock },
    weather: { component: Weather, isVisible: () => hasWeather },
    'ha.status': { component: HouseStatus, isVisible: () => hasHome },
    'house.summary': { component: HouseSummary, isVisible: () => hasCards(house, choices) },
    scenes: { component: Scenes, isVisible: () => hasScenes(house, choices) },
    'launcher.row': { component: LauncherRow },
    'launcher.grid': { component: LauncherGrid },
    keyhints: { component: KeyHints },
  };
}
