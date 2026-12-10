import type { PlatformAdapter, RemoteKey } from '../platform';

/** A key down again sooner than this, with no key up in between, is the same press. */
const REPEAT_GAP_MS = 700;

/**
 * Back and color keys; arrows and OK belong to the spatial navigation library. A held key counts
 * once, so a long Back does not go all the way out of the app. Does not rely on
 * KeyboardEvent.repeat, which is not verified on the TV.
 */
export function listenRemoteKeys(
  codes: PlatformAdapter['keys']['codes'],
  onPress: (key: RemoteKey) => void,
): () => void {
  let heldCode: number | null = null;
  let lastAt = 0;

  const onKeyDown = (event: KeyboardEvent) => {
    const key = codes[event.keyCode];
    if (!key) return;
    event.preventDefault();
    const now = Date.now();
    const isRepeat = heldCode === event.keyCode && now - lastAt <= REPEAT_GAP_MS;
    heldCode = event.keyCode;
    lastAt = now;
    if (!isRepeat) onPress(key);
  };
  const onKeyUp = () => {
    heldCode = null;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
