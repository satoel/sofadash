import './styles/index.css';
import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { App } from './App';
import { APP_NAME } from './brand';
import { watchDomReady } from './debug/boot';
import { createPlatform } from './platform';
import { createServices } from './services';
import { watchTheme } from './themes/apply';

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

const platform = createPlatform();
const showSampleHouse = __DEV__ && !/[?&]no-house\b/.test(location.search);
const services = createServices(platform, showSampleHouse);

watchTheme(services.settings);
// Otherwise it misses the transforms that scroll the lists of cards.
init({ useGetBoundingClientRect: true });
// The splash of index.html; Preact would draw beside it. Same task, so no blank frame.
root.textContent = '';
render(<App platform={platform} services={services} />, root);
