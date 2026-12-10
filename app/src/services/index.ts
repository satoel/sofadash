import type { PlatformAdapter } from '../platform';
import { type AppsService, createApps } from './apps';
import { type AudioService, createAudio } from './audio';
import { createHdmi, type HdmiService } from './hdmi';
import { createHomeAssistant, type HomeAssistantService } from './home-assistant';
import { connectToSample } from './home-assistant/sample';
import { createNotifications, type NotificationsService } from './notifications';
import { createSound } from './notifications/sound';
import { createSettings, type SettingsService } from './settings';
import { createWeather, type WeatherService } from './weather';
import { openMeteo } from './weather-api';

export interface Services {
  apps: AppsService;
  audio: AudioService;
  hdmi: HdmiService;
  home: HomeAssistantService;
  linker: PlatformAdapter['linker'];
  notifications: NotificationsService;
  settings: SettingsService;
  weather: WeatherService;
}

export function createServices(platform: PlatformAdapter, hasSampleHome: boolean): Services {
  const settings = createSettings();
  const audio = createAudio(platform.audio);
  const hdmi = createHdmi(platform, audio, settings);
  return {
    apps: createApps(platform.apps),
    audio,
    hdmi,
    // The sample is not in the bundle of the TV.
    home: createHomeAssistant(
      settings,
      __DEV__ && hasSampleHome ? { connect: connectToSample, isSample: true } : {},
    ),
    linker: platform.linker,
    notifications: createNotifications(settings, createSound(platform.audio, hdmi)),
    settings,
    weather: createWeather(openMeteo, settings, platform.lifecycle),
  };
}
