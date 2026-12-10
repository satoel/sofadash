import { markAfterPaint, markBoot } from './debug/boot';
import type { PlatformAdapter } from './platform';
import type { Services } from './services';

const APP_LIST_DELAY_MS = 500;

/** Everything that has to happen once the first screen is drawn, and never before. */
export function startUp(
  platform: PlatformAdapter,
  { apps, audio, hdmi, home, weather }: Services,
): void {
  markAfterPaint('firstRender');
  markBoot('focusReady');
  platform.keys.register();
  hdmi.start();
  weather.start();
  const stopWatching = home.store.subscribe(() => {
    if (home.store.get().status !== 'connected') return;
    markBoot('house');
    stopWatching();
  });
  home.start();
  hdmi
    .refresh()
    .then(() => markBoot('sources'))
    .catch((error) => console.error('Could not list inputs', error));

  // Listing apps takes seconds on the TV: the first paint goes first.
  setTimeout(() => {
    apps
      .refresh()
      .then(() => markBoot('apps'))
      .catch((error) => console.error('Could not list apps', error));
  }, APP_LIST_DELAY_MS);

  window.addEventListener('pagehide', () => audio.restore());
}
