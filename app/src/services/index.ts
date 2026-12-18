import type { PlatformAdapter } from '../platform';
import { type AppsService, createApps } from './apps';
import { type AudioService, createAudio } from './audio';
import { createHdmi, type HdmiService } from './hdmi';
import { createHomeAssistant, type HomeAssistantService } from './home-assistant';
import { createInterruptions, type InterruptionsService } from './interruptions';
import { connectToSample } from './home-assistant/sample';
import { createJellyfin, type JellyfinService } from './jellyfin';
import { createMoonlight, type MoonlightService } from './moonlight';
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
  interruptions: InterruptionsService;
  jellyfin: JellyfinService;
  linker: PlatformAdapter['linker'];
  moonlight: MoonlightService;
  notifications: NotificationsService;
  settings: SettingsService;
  weather: WeatherService;
}

export function createServices(platform: PlatformAdapter, hasSampleHome: boolean): Services {
  const settings = createSettings();
  const audio = createAudio(platform.audio);
  const hdmi = createHdmi(platform, audio, settings);
  const apps = createApps(platform.apps);
  // The sample is not in the bundle of the TV.
  const home = createHomeAssistant(
    settings,
    __DEV__ && hasSampleHome ? { connect: connectToSample, isSample: true } : {},
  );
  return {
    apps,
    audio,
    hdmi,
    home,
    interruptions: createInterruptions(platform.lookout, home, settings),
    jellyfin: createJellyfin(settings),
    linker: platform.linker,
    moonlight: createMoonlight({
      settings,
      sunshine: platform.sunshine,
      launchWith: platform.apps.launchWith,
      apps: apps.store,
      home,
    }),
    notifications: createNotifications(settings, createSound(platform.audio, hdmi)),
    settings,
    weather: createWeather(openMeteo, settings, platform.lifecycle),
  };
}
