import { markAfterPaint, markBoot } from './debug/boot';
import type { PlatformAdapter } from './platform';
import type { Services } from './services';
import { startTests } from './services/notifications/tests';

const APP_LIST_DELAY_MS = 500;

/** Everything that has to happen once the first screen is drawn, and never before. */
export function startUp(
  platform: PlatformAdapter,
  {
    apps,
    audio,
    hdmi,
    home,
    interruptions,
    jellyfin,
    moonlight,
    notifications,
    settings,
    weather,
  }: Services,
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
  home.onMoment((moment) => {
    if (moment.type === 'over') return notifications.dismiss(moment.tag);
    if (moment.type === 'bell' && !settings.get().notifications.showBell) return;
    // It is on the screen already, big.
    if (interruptions.isEcho(moment.notification.tag)) return;
    notifications.show(moment.notification);
  });
  home.start();
  // Both are off unless the user turned them on.
  jellyfin.start();
  moonlight.start();
  startTests(notifications, () => {
    const { doorbellCamera } = settings.get().notifications;
    const { house } = home.store.get();
    const ids = (house ? house.tiles : []).reduce(
      (all, { entities }) => all.concat(entities.map(({ id }) => id)),
      doorbellCamera ? [doorbellCamera.id] : ([] as string[]),
    );
    return ids.filter((id) => id.indexOf('camera.') === 0)[0] || '';
  });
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
