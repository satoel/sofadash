import './styles.css';
import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { App } from './App';
import { APP_NAME } from './brand';
import { watchDomReady } from './debug/boot';
import { createPlatform } from './platform';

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

init();
render(<App platform={createPlatform()} />, root);
