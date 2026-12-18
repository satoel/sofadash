import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { AppContext, type AppContextValue } from './app-context';
import { Backdrop } from './components/Backdrop';
import { NotificationLayer } from './components/NotificationLayer';
import { DebugOverlay } from './debug/DebugOverlay';
import { Deck } from './navigation/Deck';
import { pageOf } from './navigation/pages';
import { debugPanel } from './debug/panel';
import { DEBUG_COMBO, listenCombo, RESET_LOOKS_COMBO } from './input/combos';
import { createScreensaver } from './input/screensaver';
import { setLanguage } from './i18n';
import { listenNotificationKeys, type NotificationKey } from './input/notification-keys';
import { listenRemoteKeys } from './input/remote-keys';
import type { PlatformAdapter } from './platform';
import { HOME, parentOf, type Route, type SettingsSection } from './routes';
import { AppMenuScreen } from './screens/AppMenuScreen';
import { AppIconScreen } from './screens/AppIconScreen';
import { AppsScreen } from './screens/AppsScreen';
import { CameraScreen } from './screens/CameraScreen';
import { CityScreen } from './screens/CityScreen';
import { ColorKeyScreen } from './screens/ColorKeyScreen';
import { DoorbellScreen } from './screens/DoorbellScreen';
import { GamesScreen } from './screens/GamesScreen';
import { HomeScreen } from './screens/HomeScreen';
import { HouseEditorScreen } from './screens/HouseEditorScreen';
import { HouseEditTileScreen } from './screens/HouseEditTileScreen';
import { HousePickerScreen } from './screens/HousePickerScreen';
import { HouseOrderScreen } from './screens/HouseOrderScreen';
import { HouseScreen } from './screens/HouseScreen';
import { HouseTileNameScreen } from './screens/HouseTileNameScreen';
import { HouseTileScreen } from './screens/HouseTileScreen';
import { InterruptionScreen } from './screens/InterruptionScreen';
import { JellyfinScreen } from './screens/JellyfinScreen';
import { JellyfinSignInScreen } from './screens/JellyfinSignInScreen';
import { LinkScreen } from './screens/LinkScreen';
import { ThemeInstallScreen } from './screens/ThemeInstallScreen';
import { MoonlightSetupScreen } from './screens/MoonlightSetupScreen';
import { MoonlightWakeScreen } from './screens/MoonlightWakeScreen';
import { OverlayScreen } from './screens/OverlayScreen';
import { PlayerScreen } from './screens/PlayerScreen';
import { ResetScreen } from './screens/ResetScreen';
import { ScreenMenuScreen } from './screens/ScreenMenuScreen';
import { ScreenNameScreen } from './screens/ScreenNameScreen';
import { ScreensaverScreen } from './screens/ScreensaverScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SetupScreen } from './screens/SetupScreen';
import { SignInScreen } from './screens/SignInScreen';
import { SourceMenuScreen } from './screens/SourceMenuScreen';
import { SourceNameScreen } from './screens/SourceNameScreen';
import type { Services } from './services';
import { hasRooms } from './services/home-assistant/rooms';
import { resetLooks } from './services/settings';
import { appIdOf, type Shortcut } from './services/shortcuts';
import { useStore } from './services/store';
import { startUp } from './startup';

/** Where nobody is watching something, nor in the middle of writing. */
const RESTFUL: Array<Route['name']> = [
  'home',
  'apps',
  'settings',
  'app-menu',
  'source-menu',
  'color-key',
  'house',
  'house-tile',
  'house-editor',
  'house-order',
  'jellyfin',
  'games',
  'page',
  'screen-menu',
];

/** Where the rooms of the house are in sight, or one step away. */
const IN_THE_HOUSE: Array<Route['name']> = ['house', 'house-tile', 'camera', 'doorbell-camera'];

/** Where OK and Back are for what is being written. */
const TYPING: Array<Route['name']> = [
  'city',
  'sign-in',
  'source-name',
  'house-tile-name',
  'reset',
  'jellyfin-sign-in',
  'moonlight-setup',
  'theme-install',
  'screen-name',
];
/** A notification does not take the keys of somebody who was about to press something else. */
const SURPRISE_MS = 800;

interface AppProps {
  platform: PlatformAdapter;
  services: Services;
}

export function App({ platform, services }: AppProps) {
  const { language, setup } = useStore(services.settings);
  // Before anything below is drawn. A change of language renders everything again from here.
  setLanguage(language.id);
  const [route, setRoute] = useState<Route>(() =>
    setup.done ? HOME : { name: 'setup', step: 'language' },
  );
  const showDebug = useStore(debugPanel);

  // For the key listeners, which outlive every render.
  const currentRoute = useRef(route);
  currentRoute.current = route;
  const lastSection = useRef<SettingsSection>('appearance');
  if (route.name === 'settings') lastSection.current = route.section;

  const saver = useMemo(
    () =>
      createScreensaver({
        timeoutMs() {
          const { enabled, minutes } = services.settings.get().screensaver;
          return enabled ? minutes * 60000 : null;
        },
        isAllowed: () => RESTFUL.indexOf(currentRoute.current.name) >= 0,
      }),
    [],
  );
  const isResting = useStore(saver.store);

  const context = useMemo<AppContextValue>(() => {
    const { apps, hdmi, interruptions, settings } = services;
    return {
      ...services,
      goTo: setRoute,
      showScreensaver: saver.show,
      openApp(appId) {
        hdmi.suspend();
        apps.launch(appId).catch((error) => {
          console.error('Could not open the app', error);
          hdmi.resume();
        });
      },
      openSource(sourceId, isDirect = settings.get().hdmi.openMode === 'direct') {
        if (!isDirect) return setRoute({ name: 'overlay', sourceId });
        interruptions
          .arm(sourceId)
          .then(() => hdmi.openDirect(sourceId))
          .catch((error) => console.error('Direct HDMI failed', error));
      },
    };
  }, []);

  useEffect(() => {
    startUp(platform, services);
    // Before the screensaver, which takes every key.
    listenNotificationKeys(platform.keys.codes, notificationAction);
    saver.start();
    listenCombo(DEBUG_COMBO, () => debugPanel.set(!debugPanel.get()));
    // Back from an input in direct mode, maybe because of the doorbell.
    const comeBack = () =>
      services.interruptions.collect().then((found) => {
        if (!found) return;
        saver.store.set(false);
        setRoute({ name: 'interruption', ...found });
      });
    comeBack();
    platform.lifecycle.onVisibilityChange((visible) => visible && comeBack());
    // The way out of a theme or a layout that cannot be used.
    listenCombo(RESET_LOOKS_COMBO, () => resetLooks(services.settings));
    listenRemoteKeys(platform.keys.codes, (key) => {
      const current = currentRoute.current;
      if (key === 'back') {
        const parent = parentOf(current);
        if (parent) return setRoute(parent);
        services.hdmi.suspend();
        platform.lifecycle.exit();
      } else if (current.name === 'home') {
        runShortcut(services.settings.get().keys[key]);
      }
    });
  }, []);

  // The screensaver may be looking at them too, over whatever screen it covers.
  useEffect(() => {
    if (!isResting && IN_THE_HOUSE.indexOf(route.name) < 0) services.home.closeRooms();
  }, [route.name, isResting]);

  /** OK shows the camera it is about, and Back closes the one that would stay. */
  function notificationAction(key: NotificationKey): (() => void) | null {
    const route = currentRoute.current;
    if (TYPING.indexOf(route.name) >= 0) return null;
    const { store, dismiss } = services.notifications;
    const [notification] = store
      .get()
      .filter(({ cameraId, seconds }) => cameraId || (key === 'back' && seconds === null))
      .slice(-1);
    if (!notification || Date.now() - notification.shownAt < SURPRISE_MS) return null;
    return () => {
      dismiss(notification.tag);
      if (key === 'back') return;
      services.home.watchCamera(notification.cameraId);
      saver.store.set(false);
      setRoute({
        name: 'doorbell-camera',
        entityId: notification.cameraId,
        back: route.name === 'doorbell-camera' ? route.back : route,
      });
    };
  }

  function runShortcut(shortcut: Shortcut) {
    const appId = appIdOf(shortcut);
    const { liveId } = services.hdmi.store.get();
    if (appId) context.openApp(appId);
    else if (shortcut === 'apps') setRoute({ name: 'apps' });
    else if (shortcut === 'house') {
      if (hasRooms(services.home.store.get(), services.settings.get())) setRoute({ name: 'house' });
    } else if (shortcut === 'settings')
      setRoute({ name: 'settings', section: lastSection.current });
    else if (shortcut === 'input' && liveId) context.openSource(liveId);
  }

  function renderScreen() {
    switch (route.name) {
      case 'home':
        return <HomeScreen />;
      case 'apps':
        return <AppsScreen />;
      case 'settings':
        return <SettingsScreen section={route.section} />;
      case 'overlay':
        return <OverlayScreen sourceId={route.sourceId} />;
      case 'city':
        return <CityScreen />;
      case 'camera':
        return <CameraScreen entityId={route.entityId} />;
      case 'doorbell-camera':
        return <CameraScreen key={route.entityId} entityId={route.entityId} />;
      case 'doorbell':
        return <DoorbellScreen key={route.pick} pick={route.pick} />;
      case 'reset':
        return <ResetScreen />;
      case 'house':
        return <HouseScreen />;
      case 'house-tile':
        return <HouseTileScreen tileId={route.tileId} />;
      case 'house-editor':
        return <HouseEditorScreen />;
      case 'house-edit-tile':
        return <HouseEditTileScreen tileId={route.tileId} />;
      case 'house-tile-name':
        return <HouseTileNameScreen tileId={route.tileId} />;
      case 'house-picker':
        return <HousePickerScreen tileId={route.tileId} />;
      case 'house-order':
        return <HouseOrderScreen key={route.pick} pick={route.pick} />;
      case 'app-icon':
        return <AppIconScreen appId={route.appId} from={route.from} />;
      case 'link':
        return <LinkScreen from={route.from} />;
      case 'sign-in':
        return <SignInScreen from={route.from} />;
      case 'setup':
        return <SetupScreen key={route.step} step={route.step} />;
      case 'color-key':
        return <ColorKeyScreen color={route.color} />;
      case 'app-menu':
        return <AppMenuScreen appId={route.appId} from={route.from} />;
      case 'source-menu':
        return <SourceMenuScreen sourceId={route.sourceId} from={route.from} />;
      case 'source-name':
        return <SourceNameScreen sourceId={route.sourceId} from={route.from} />;
      case 'jellyfin':
        return <JellyfinScreen />;
      case 'jellyfin-sign-in':
        return <JellyfinSignInScreen key={route.method} method={route.method} />;
      case 'player':
        return <PlayerScreen key={route.item.id} item={route.item} from={route.from} />;
      case 'games':
        return <GamesScreen />;
      case 'moonlight-setup':
        return <MoonlightSetupScreen />;
      case 'moonlight-wake':
        return <MoonlightWakeScreen />;
      case 'interruption':
        return <InterruptionScreen sourceId={route.sourceId} notification={route.notification} />;
      case 'theme-install':
        return <ThemeInstallScreen key={route.update || ''} update={route.update} />;
      case 'page': {
        const page = services.settings.get().screens.own.filter(({ id }) => id === route.id)[0];
        return page ? <HomeScreen key={page.id} page={page} /> : <HomeScreen key="home" />;
      }
      case 'screen-menu':
        return <ScreenMenuScreen id={route.id} />;
      case 'screen-name':
        return <ScreenNameScreen id={route.id} />;
    }
  }

  const page = pageOf(route);

  return (
    <AppContext.Provider value={context}>
      <Backdrop />
      {isResting ? (
        <ScreensaverScreen />
      ) : page ? (
        <Deck page={page} section={lastSection.current}>
          {renderScreen()}
        </Deck>
      ) : (
        renderScreen()
      )}
      <NotificationLayer />
      {showDebug && <DebugOverlay />}
    </AppContext.Provider>
  );
}
