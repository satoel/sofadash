import './fonts.css';
import './styles.css';
import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { App } from './App';
import { APP_NAME } from './brand';
import { watchDomReady } from './debug/boot';
import { createPlatform } from './platform';
import { createApps } from './services/apps';
import { createAudio } from './services/audio';
import { createHdmi } from './services/hdmi';
import { createSampleHouse } from './services/house';
import { createSettings } from './services/settings';
import { createWeather } from './services/weather';
import { openMeteo } from './services/weather-api';
import { defaultTheme } from './themes';
import { applyTokens } from './themes/tokens';

const root = document.getElementById('app')!;
document.title = APP_NAME;
watchDomReady();

if (__DEV__) {
  // Fit the 1920×1080 stage in whatever window the browser has.
  const fit = () => {
    const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    root.style.transform = `scale(${scale})`;
  };
  fit();
  window.addEventListener('resize', fit);
}

applyTokens(document.documentElement, defaultTheme.tokens, defaultTheme.tokens);

const platform = createPlatform();
const settings = createSettings();
const audio = createAudio(platform.audio);
const showSampleHouse = __DEV__ && !/[?&]no-house\b/.test(location.search);

init();
render(
  <App
    platform={platform}
    initialTheme={defaultTheme}
    services={{
      apps: createApps(platform.apps),
      audio,
      hdmi: createHdmi(platform, audio, settings),
      house: showSampleHouse ? createSampleHouse() : null,
      settings,
      weather: createWeather(openMeteo, settings, platform.lifecycle),
    }}
  />,
  root,
);
