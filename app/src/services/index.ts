import type { PlatformAdapter } from '../platform';
import { type AppsService, createApps } from './apps';
import { type AudioService, createAudio } from './audio';
import { createHdmi, type HdmiService } from './hdmi';
import type { House } from './house';
import { createSettings, type SettingsService } from './settings';
import { createWeather, type WeatherService } from './weather';
import { openMeteo } from './weather-api';

export interface Services {
  apps: AppsService;
  audio: AudioService;
  hdmi: HdmiService;
  house: House | null;
  settings: SettingsService;
  weather: WeatherService;
}

export function createServices(platform: PlatformAdapter, house: House | null): Services {
  const settings = createSettings();
  const audio = createAudio(platform.audio);
  return {
    apps: createApps(platform.apps),
    audio,
    hdmi: createHdmi(platform, audio, settings),
    house,
    settings,
    weather: createWeather(openMeteo, settings, platform.lifecycle),
  };
}
