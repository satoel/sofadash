import type { Rect } from '../../platform';
import type { SettingsService } from '../settings';
import { createStore, type Store } from '../store';

export const POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
] as const;
export type Position = (typeof POSITIONS)[number];

export const SIZES = ['s', 'm', 'l'] as const;
export type Size = (typeof SIZES)[number];

export type NotificationSound = 'ping' | 'tv' | 'none';

/** How it looks: what the user chose in the settings. */
export interface Look {
  size: Size;
  position: Position;
  /** Percent of the background that lets see what is behind. */
  transparency: number;
}

export interface Notification {
  /** A new one takes the place of the old one with the same tag. */
  tag: string;
  title: string;
  text: string;
  /** The address of a picture. Empty for none. */
  image: string;
  /** The id of a camera of the house. Empty for none. */
  cameraId: string;
  /** Null until somebody closes it. */
  seconds: number | null;
  look: Look;
}

export interface ShownNotification extends Notification {
  key: number;
  shownAt: number;
}

export interface NewNotification extends Partial<Omit<Notification, 'look'>> {
  look?: Partial<Look>;
  /** Without sound. */
  isQuiet?: boolean;
  /** Even if the user turned them off: for those they are trying out. */
  isTest?: boolean;
}

export interface NotificationsService {
  /** Oldest first. */
  store: Store<ReadonlyArray<ShownNotification>>;
  /** Where they are on the page, so that no video is painted over them. */
  covered: Store<ReadonlyArray<Rect>>;
  show(notification: NewNotification): void;
  dismiss(tag: string): void;
  /** Only the sound of one. */
  chime(): void;
}

const MAX_SHOWN = 3;
/** Several at once sound like one. */
const SOUND_GAP_MS = 1000;

export function createNotifications(
  settings: SettingsService,
  playSound: (sound: NotificationSound) => void,
): NotificationsService {
  const store = createStore<ReadonlyArray<ShownNotification>>([]);
  const timers: Record<number, ReturnType<typeof setTimeout>> = {};
  let lastKey = 0;
  let soundAt = -SOUND_GAP_MS;

  function keep(list: ReadonlyArray<ShownNotification>): void {
    for (const { key } of store.get()) {
      if (list.some((one) => one.key === key)) continue;
      clearTimeout(timers[key]);
      delete timers[key];
    }
    store.set(list);
  }

  function chime(): void {
    if (Date.now() - soundAt < SOUND_GAP_MS) return;
    soundAt = Date.now();
    playSound(settings.get().notifications.sound);
  }

  const dismiss = (tag: string) => {
    if (store.get().some((one) => one.tag === tag)) {
      keep(store.get().filter((one) => one.tag !== tag));
    }
  };

  return {
    store,
    covered: createStore<ReadonlyArray<Rect>>([]),
    dismiss,
    chime,
    show({ look, isQuiet, isTest, ...content }) {
      const { enabled, seconds, size, position, transparency } = settings.get().notifications;
      // Nobody would see it: the TV is on something else.
      if ((!enabled && !isTest) || document.hidden) return;
      const key = ++lastKey;
      const shown: ShownNotification = {
        tag: `#${key}`,
        title: '',
        text: '',
        image: '',
        cameraId: '',
        seconds,
        ...content,
        look: { size, position, transparency, ...look },
        key,
        shownAt: Date.now(),
      };
      const others = store.get().filter(({ tag }) => tag !== shown.tag);
      keep(others.concat(shown).slice(-MAX_SHOWN));
      if (shown.seconds !== null) {
        timers[key] = setTimeout(
          () => keep(store.get().filter((one) => one.key !== key)),
          shown.seconds * 1000,
        );
      }
      if (!isQuiet) chime();
    },
  };
}
