import type { RemoteKey } from '../platform';

const OK = 13;
/** A key down again sooner than this, with no key up in between, is the same press. */
const REPEAT_GAP_MS = 700;

export type NotificationKey = 'ok' | 'back';

/**
 * Lets a notification on screen take OK and Back. Only a press that starts with it there: the
 * one that was going on was for whatever was below.
 */
export function listenNotificationKeys(
  codes: Readonly<Record<number, RemoteKey>>,
  /** What the key does to the notification on screen. Null if it is not for it. */
  actionFor: (key: NotificationKey) => (() => void) | null,
): () => void {
  let downCode = 0;
  let downAt = 0;
  let isTaken = false;

  function swallow(event: Event): void {
    event.stopImmediatePropagation();
    event.preventDefault();
  }

  function onKeyDown(event: KeyboardEvent): void {
    const { keyCode } = event;
    const now = Date.now();
    const isRepeat = keyCode === downCode && now - downAt <= REPEAT_GAP_MS;
    downCode = keyCode;
    downAt = now;
    if (!isRepeat) {
      const key = keyCode === OK ? 'ok' : codes[keyCode] === 'back' ? 'back' : null;
      const action = key && actionFor(key);
      isTaken = !!action;
      if (action) action();
    }
    if (isTaken) swallow(event);
  }

  function onKeyUp(event: KeyboardEvent): void {
    if (event.keyCode !== downCode) return;
    downCode = 0;
    if (isTaken) swallow(event);
    isTaken = false;
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
  };
}
