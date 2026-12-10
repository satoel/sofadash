import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { AppContext, type AppContextValue } from './app-context';
import { Backdrop } from './components/Backdrop';
import { DebugOverlay } from './debug/DebugOverlay';
import { debugPanel } from './debug/panel';
import { DEBUG_COMBO, listenCombo, RESET_LOOKS_COMBO } from './input/combos';
import { createScreensaver } from './input/screensaver';
import { setLanguage } from './i18n';
import { listenRemoteKeys } from './input/remote-keys';
import type { PlatformAdapter } from './platform';
import { HOME, parentOf, type Route, type SettingsSection } from './routes';
import { AppMenuScreen } from './screens/AppMenuScreen';
import { AppIconScreen } from './screens/AppIconScreen';
import { AppsScreen } from './screens/AppsScreen';
import { CameraScreen } from './screens/CameraScreen';
import { CityScreen } from './screens/CityScreen';
import { ColorKeyScreen } from './screens/ColorKeyScreen';
import { HomeScreen } from './screens/HomeScreen';
import { HouseEditorScreen } from './screens/HouseEditorScreen';
import { HouseEditTileScreen } from './screens/HouseEditTileScreen';
import { HousePickerScreen } from './screens/HousePickerScreen';
import { HouseScenesScreen } from './screens/HouseScenesScreen';
import { HouseTileNameScreen } from './screens/HouseTileNameScreen';
import { HouseTileScreen } from './screens/HouseTileScreen';
import { LinkScreen } from './screens/LinkScreen';
import { OverlayScreen } from './screens/OverlayScreen';
import { ScreensaverScreen } from './screens/ScreensaverScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SetupScreen } from './screens/SetupScreen';
import { SignInScreen } from './screens/SignInScreen';
import { SourceMenuScreen } from './screens/SourceMenuScreen';
import { SourceNameScreen } from './screens/SourceNameScreen';
import type { Services } from './services';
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
  'house-tile',
  'house-editor',
  'house-scenes',
];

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
    const { apps, hdmi, settings } = services;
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
      openSource(sourceId) {
        if (settings.get().hdmi.openMode === 'overlay') {
          setRoute({ name: 'overlay', sourceId });
        } else {
          hdmi.openDirect(sourceId).catch((error) => console.error('Direct HDMI failed', error));
        }
      },
    };
  }, []);

  useEffect(() => {
    startUp(platform, services);
    saver.start();
    listenCombo(DEBUG_COMBO, () => debugPanel.set(!debugPanel.get()));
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

  function runShortcut(shortcut: Shortcut) {
    const appId = appIdOf(shortcut);
    const { liveId } = services.hdmi.store.get();
    if (appId) context.openApp(appId);
    else if (shortcut === 'apps') setRoute({ name: 'apps' });
    else if (shortcut === 'settings') setRoute({ name: 'settings', section: lastSection.current });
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
      case 'house-scenes':
        return <HouseScenesScreen />;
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
    }
  }

  return (
    <AppContext.Provider value={context}>
      <Backdrop />
      {isResting ? <ScreensaverScreen /> : renderScreen()}
      {showDebug && <DebugOverlay />}
    </AppContext.Provider>
  );
}
