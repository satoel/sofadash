import type { PlatformAdapter, RemoteKey } from '../platform';
import { createHoldDetector, type KeyGesture } from './hold-detector';

/** Back and color keys. Arrows and OK belong to the spatial navigation library. */
export function listenRemoteKeys(
  codes: PlatformAdapter['keys']['codes'],
  onKey: (key: RemoteKey, gesture: Exclude<KeyGesture, null>) => void,
): () => void {
  const detector = createHoldDetector();

  const onKeyDown = (event: KeyboardEvent) => {
    const key = codes[event.keyCode];
    if (!key) return;
    event.preventDefault();
    const gesture = detector.down(key, Date.now());
    if (gesture) onKey(key, gesture);
  };
  const onKeyUp = () => detector.up();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
