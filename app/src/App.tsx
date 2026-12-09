import { useEffect, useState } from 'preact/hooks';
import { APP_SLUG } from './brand';
import { markAfterPaint, markBoot } from './debug/boot';
import { DebugOverlay } from './debug/DebugOverlay';
import { listenRemoteKeys } from './input/remote-keys';
import type { PlatformAdapter, RemoteKey } from './platform';
import { PlatformContext } from './platform/context';
import { TestScreen } from './screens/TestScreen';

const DEBUG_STORAGE_KEY = `${APP_SLUG}:debug`;

function isDebugOn(): boolean {
  return /[?&]debug\b/.test(location.search) || localStorage.getItem(DEBUG_STORAGE_KEY) === '1';
}

export function App({ platform }: { platform: PlatformAdapter }) {
  const [debug, setDebug] = useState(isDebugOn);
  const [seenKeys, setSeenKeys] = useState<RemoteKey[]>([]);
  const [lastKey, setLastKey] = useState('');
  const [appCount, setAppCount] = useState<number | null>(null);

  useEffect(() => {
    markAfterPaint('firstRender');
    platform.keys.register();

    // Listing apps takes seconds on the TV: start it once the first paint is out of the way.
    const timer = setTimeout(() => {
      platform.apps
        .list()
        .then((apps) => {
          setAppCount(apps.length);
          markBoot('apps');
        })
        .catch((error) => console.error('Could not list apps', error));
    }, 500);

    const showKey = (event: KeyboardEvent) => setLastKey(String(event.keyCode));
    window.addEventListener('keydown', showKey);
    const stopKeys = listenRemoteKeys(platform.keys.codes, (key, gesture) => {
      if (key === 'back') {
        if (gesture === 'press') {
          const exit = () => platform.lifecycle.exit();
          platform.video.hide().then(exit, exit);
        }
        return;
      }
      setSeenKeys((keys) => (keys.indexOf(key) >= 0 ? keys : keys.concat(key)));
      if (key === 'blue' && gesture === 'hold') setDebug((on) => !on);
    });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', showKey);
      stopKeys();
    };
  }, []);

  useEffect(() => localStorage.setItem(DEBUG_STORAGE_KEY, debug ? '1' : '0'), [debug]);

  return (
    <PlatformContext.Provider value={platform}>
      <TestScreen seenKeys={seenKeys} />
      {debug && <DebugOverlay lastKey={lastKey} appCount={appCount} />}
    </PlatformContext.Provider>
  );
}
