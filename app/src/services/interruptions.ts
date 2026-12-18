import type { LookoutAlert, PlatformAdapter } from '../platform';
import { wait } from './async';
import { alarmNotification } from './home-assistant/alarm';
import { doorbellNotification } from './home-assistant/doorbell';
import type { HomeAssistantService } from './home-assistant';
import type { NewNotification } from './notifications';
import { EVENT_TYPE, notificationFrom } from './notifications/event';
import type { SettingsService } from './settings';
import { readJson, writeJson } from './storage';

/** For the service to start listening, and no more: the input is waiting. */
const ARM_MS = 2500;
/** The page may also hear about what brought it back, once it reconnects. */
const ECHO_MS = 30000;
/** Kept in case the TV closed the page while it was behind the input. */
const ARMED_KEY = 'lookout';

/** Something important while the TV was on an input in direct mode (RF-18). */
export interface Interruption {
  sourceId: string;
  notification: NewNotification;
}

export interface InterruptionsService {
  /** Before passing an input on to the TV. Never rejects, and never takes long. */
  arm(sourceId: string): Promise<void>;
  /** Back in the app: what brought it back, once. */
  collect(): Promise<Interruption | null>;
  /** Whether a notification is the one that already brought the app back. */
  isEcho(tag: string | undefined): boolean;
}

export function createInterruptions(
  lookout: PlatformAdapter['lookout'],
  home: Pick<HomeAssistantService, 'credentials'>,
  settings: SettingsService,
): InterruptionsService {
  let last: { tag: string; at: number } | null = null;

  function notificationOf(alert: LookoutAlert): NewNotification | null {
    const { notifications, homeAssistant } = settings.get();
    if (alert.kind === 'event') return notificationFrom(alert.data, homeAssistant.url);
    return (alert.kind === 'alarm' ? alarmNotification : doorbellNotification)(notifications);
  }

  return {
    async arm(sourceId) {
      const credentials = home.credentials();
      const { hdmi, notifications } = settings.get();
      if (!credentials || !hdmi.directAlerts || !notifications.enabled) return;
      writeJson(ARMED_KEY, true);
      const id = (named: { id: string } | null) => (named ? named.id : '');
      const watching = lookout.watch({
        ...credentials,
        sourceId,
        doorbell: id(notifications.doorbell),
        alarm: id(notifications.alarm),
        event: EVENT_TYPE,
      });
      // The service may answer long after the input is open: a late failure is still logged.
      const armed = watching.catch((error) =>
        console.error('The TV will not watch the house', error),
      );
      await Promise.race([armed, wait(ARM_MS)]);
    },
    async collect() {
      if (!readJson(ARMED_KEY, false)) return null;
      writeJson(ARMED_KEY, false);
      try {
        const { alert, sourceId } = await lookout.take();
        const notification = alert && sourceId && notificationOf(alert);
        if (!notification) return null;
        last = { tag: notification.tag || '', at: Date.now() };
        return { sourceId: sourceId!, notification };
      } catch (error) {
        // Not running: it saw nothing.
        console.warn('Nothing from the service', error);
        return null;
      }
    },
    isEcho: (tag) => !!tag && !!last && last.tag === tag && Date.now() - last.at < ECHO_MS,
  };
}
