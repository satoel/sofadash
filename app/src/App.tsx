import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { AppContext, type AppContextValue, type Route, type SettingsSection } from './app-context';
import { markAfterPaint, markBoot } from './debug/boot';
import { DebugOverlay } from './debug/DebugOverlay';
import { listenRemoteKeys } from './input/remote-keys';
import type { PlatformAdapter } from './platform';
import { AppMenuScreen } from './screens/AppMenuScreen';
import { AppsScreen } from './screens/AppsScreen';
import { CityScreen } from './screens/CityScreen';
import { HomeScreen } from './screens/HomeScreen';
import { OverlayScreen } from './screens/OverlayScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SourceMenuScreen } from './screens/SourceMenuScreen';
import { SourceNameScreen } from './screens/SourceNameScreen';
import type { AppsService } from './services/apps';
import type { AudioService } from './services/audio';
import type { HdmiService } from './services/hdmi';
import type { House } from './services/house';
import type { SettingsService } from './services/settings';
import { readJson, writeJson } from './services/storage';
import { useStore } from './services/store';
import type { WeatherService } from './services/weather';
import { defaultTheme, type Theme } from './themes';
import { ThemeBoundary } from './themes/ThemeBoundary';

export interface Services {
  apps: AppsService;
  audio: AudioService;
  hdmi: HdmiService;
  house: House | null;
  settings: SettingsService;
  weather: WeatherService;
}

const HOME: Route = { name: 'home' };

/** Where Back goes. */
function parentOf(route: Route): Route {
  switch (route.name) {
    case 'city':
      return { name: 'settings', section: 'clock' };
    case 'app-menu':
      return { name: route.from };
    case 'source-menu':
      return route.from === 'home' ? HOME : { name: 'settings', section: 'hdmi' };
    case 'source-name':
      return { ...route, name: 'source-menu' };
    default:
      return HOME;
  }
}

interface AppProps {
  platform: PlatformAdapter;
  services: Services;
  initialTheme: Theme;
}

export function App({ platform, services, initialTheme }: AppProps) {
  const { apps, audio, hdmi, house, settings, weather } = services;
  const [route, setRoute] = useState(HOME);
  const [theme, setTheme] = useState(initialTheme);
  const [debug, setDebug] = useState(
    () => /[?&]debug\b/.test(location.search) || readJson('debug', false),
  );
  const [lastKey, setLastKey] = useState('');
  const appCount = useStore(apps.store).length;
  const { sources } = useStore(hdmi.store);
  const currentRoute = useRef(route);
  currentRoute.current = route;
  const settingsSection = useRef<SettingsSection>('hdmi');
  if (route.name === 'settings') settingsSection.current = route.section;

  const context = useMemo<AppContextValue>(
    () => ({
      apps,
      hdmi,
      settings,
      weather,
      house,
      goTo: setRoute,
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
    }),
    [],
  );

  useEffect(() => {
    markAfterPaint('firstRender');
    markBoot('focusReady');
    platform.keys.register();
    hdmi.start();
    weather.start();
    hdmi
      .refresh()
      .then(() => markBoot('sources'))
      .catch((error) => console.error('Could not list inputs', error));

    // Listing apps takes seconds on the TV: start it once the first paint is out of the way.
    const timer = setTimeout(() => {
      apps
        .refresh()
        .then(() => markBoot('apps'))
        .catch((error) => console.error('Could not list apps', error));
    }, 500);

    const restoreSound = () => audio.restore();
    window.addEventListener('pagehide', restoreSound);
    const onKeyDown = (event: KeyboardEvent) => {
      setLastKey(String(event.keyCode));
    };
    window.addEventListener('keydown', onKeyDown);

    const stopKeys = listenRemoteKeys(platform.keys.codes, (key, gesture) => {
      const { name } = currentRoute.current;
      if (gesture === 'hold') {
        if (key === 'red') setDebug((on) => !on);
      } else if (key === 'back') {
        if (name !== 'home') return setRoute(parentOf(currentRoute.current));
        hdmi.suspend();
        platform.lifecycle.exit();
      } else if (name === 'home') {
        if (key === 'yellow') setRoute({ name: 'apps' });
        if (key === 'blue') setRoute({ name: 'settings', section: settingsSection.current });
      }
    });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', restoreSound);
      window.removeEventListener('keydown', onKeyDown);
      stopKeys();
    };
  }, []);

  useEffect(() => writeJson('debug', debug), [debug]);

  return (
    <AppContext.Provider value={context}>
      {route.name === 'home' && (
        <ThemeBoundary key={theme.manifest.id} onError={() => setTheme(defaultTheme)}>
          <HomeScreen theme={theme} />
        </ThemeBoundary>
      )}
      {route.name === 'apps' && <AppsScreen />}
      {route.name === 'settings' && <SettingsScreen section={route.section} />}
      {route.name === 'city' && <CityScreen />}
      {route.name === 'app-menu' && <AppMenuScreen appId={route.appId} from={route.from} />}
      {route.name === 'source-menu' && (
        <SourceMenuScreen sourceId={route.sourceId} from={route.from} />
      )}
      {route.name === 'source-name' && (
        <SourceNameScreen sourceId={route.sourceId} from={route.from} />
      )}
      {route.name === 'overlay' && <OverlayScreen sourceId={route.sourceId} />}
      {debug && <DebugOverlay lastKey={lastKey} appCount={appCount} sources={sources} />}
    </AppContext.Provider>
  );
}
