import type { PlatformAdapter } from '../platform';
import { type AppsService, createApps } from './apps';
import { type AudioService, createAudio } from './audio';
import { createHdmi, type HdmiService } from './hdmi';
import { createHomeAssistant, type HomeAssistantService } from './home-assistant';
import { connectToSample } from './home-assistant/sample';
import { createSettings, type SettingsService } from './settings';
import { createWeather, type WeatherService } from './weather';
import { openMeteo } from './weather-api';

export interface Services {
  apps: AppsService;
  audio: AudioService;
  hdmi: HdmiService;
  home: HomeAssistantService;
  linker: PlatformAdapter['linker'];
  settings: SettingsService;
  weather: WeatherService;
}

export function createServices(platform: PlatformAdapter, hasSampleHome: boolean): Services {
  const settings = createSettings();
  const audio = createAudio(platform.audio);
  return {
    apps: createApps(platform.apps),
    audio,
    hdmi: createHdmi(platform, audio, settings),
    // The sample is not in the bundle of the TV.
    home: createHomeAssistant(
      settings,
      __DEV__ && hasSampleHome ? { connect: connectToSample, isSample: true } : {},
    ),
    linker: platform.linker,
    settings,
    weather: createWeather(openMeteo, settings, platform.lifecycle),
  };
}
