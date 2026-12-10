import { createStore, type Store } from '../services/store';

const CHECK_MS = 1000;
/** So that the key that started it, still held, does not end it. */
const MIN_SHOWN_MS = 800;
/** A key down again sooner than this, with no key up in between, is the same press. */
const REPEAT_GAP_MS = 700;

export interface Screensaver {
  /** Whether it is on screen. */
  store: Store<boolean>;
  show(): void;
  start(): () => void;
}

/**
 * Shows up when nobody touches the remote. Any key ends it, and does nothing else: waking the TV
 * must not open an app nor turn off a light.
 */
export function createScreensaver({
  timeoutMs,
  isAllowed,
}: {
  /** Null to never show up by itself. */
  timeoutMs: () => number | null;
  /** False where somebody may be watching, or in the middle of something. */
  isAllowed: () => boolean;
}): Screensaver {
  const store = createStore(false);
  let lastKeyAt = Date.now();
  let shownAt = 0;
  let isSwallowing = false;

  function show(): void {
    shownAt = Date.now();
    store.set(true);
  }

  function swallow(event: Event): void {
    event.stopImmediatePropagation();
    event.preventDefault();
  }

  function onKeyDown(event: KeyboardEvent): void {
    const now = Date.now();
    const sinceLast = now - lastKeyAt;
    lastKeyAt = now;
    if (store.get()) {
      swallow(event);
      if (now - shownAt < MIN_SHOWN_MS) return;
      isSwallowing = true;
      store.set(false);
    } else if (isSwallowing) {
      if (sinceLast <= REPEAT_GAP_MS) swallow(event);
      else isSwallowing = false;
    }
  }

  function onKeyUp(event: KeyboardEvent): void {
    if (!isSwallowing) return;
    isSwallowing = false;
    swallow(event);
  }

  function onVisibilityChange(): void {
    lastKeyAt = Date.now();
    if (document.hidden && store.get()) store.set(false);
  }

  function check(): void {
    const timeout = timeoutMs();
    if (timeout === null || store.get() || document.hidden) return;
    if (!isAllowed()) lastKeyAt = Date.now();
    else if (Date.now() - lastKeyAt >= timeout) show();
  }

  return {
    store,
    show,
    start() {
      // Before anybody else hears about the key.
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('keyup', onKeyUp, true);
      document.addEventListener('visibilitychange', onVisibilityChange);
      const timer = setInterval(check, CHECK_MS);
      return () => {
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('keyup', onKeyUp, true);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        clearInterval(timer);
      };
    },
  };
}
