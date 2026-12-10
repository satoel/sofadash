import { debugPanel } from '../../debug/panel';
import { t } from '../../i18n';
import { readJson, writeJson } from '../storage';
import { createStore } from '../store';
import { type NewNotification, type NotificationsService, POSITIONS, SIZES } from '.';

/** Seconds from one test notification to the next. Zero for none. */
export const testEvery = createStore(readJson('notification-tests', 0));
testEvery.subscribe(() => writeJson('notification-tests', testEvery.get()));

const FIRST_MS = 1500;
const TRANSPARENCIES = [0, 30, 60];

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#8fb3cf"/><rect y="110" width="320" height="70" fill="#5c7a52"/><path d="M110 120V60l50-30 50 30v60z" fill="#d9cbb8"/><path d="M148 120V82h24v38z" fill="#6b4a35"/></svg>',
)}`;

/** Every kind there is. Seven of them, and eight positions: in the end, each goes everywhere. */
const FORMATS: Array<(cameraId: string) => NewNotification> = [
  () => ({ title: t('Título y texto'), text: t('Así se ve una notificación.') }),
  () => ({ title: t('Solo título') }),
  () => ({ title: '', text: t('Solo texto, sin título.') }),
  () => ({
    title: t('Texto largo'),
    text: `${t('Así se ve una notificación.')} ${t('Esta es larga, para ver dónde se corta cuando no entra todo lo que tiene para decir.')} ${t('Esta es larga, para ver dónde se corta cuando no entra todo lo que tiene para decir.')}`,
  }),
  () => ({ title: t('Con imagen'), text: t('Así se ve una notificación.'), image: PICTURE }),
  (cameraId) =>
    cameraId
      ? { title: t('Tocaron el timbre'), text: t('Con cámara'), cameraId }
      : { title: t('Tocaron el timbre'), text: t('Con cámara'), image: PICTURE },
  () => ({ title: t('Hasta cerrarla'), text: t('Así se ve una notificación.'), seconds: null }),
];

/** The nth one: they take turns, so that everything gets its chance. */
export function testNotification(n: number, cameraId: string): NewNotification {
  const content = FORMATS[n % FORMATS.length]!(cameraId);
  const number = t('Prueba {n}', { n: n + 1 });
  return {
    ...content,
    ...(content.title
      ? { title: `${number} · ${content.title}` }
      : { text: `${number} · ${content.text}` }),
    isTest: true,
    look: {
      position: POSITIONS[n % POSITIONS.length]!,
      size: SIZES[n % SIZES.length]!,
      transparency: TRANSPARENCIES[Math.floor(n / SIZES.length) % TRANSPARENCIES.length]!,
    },
  };
}

/** While the debug panel is on, and only then. */
export function startTests(
  { show }: Pick<NotificationsService, 'show'>,
  cameraId: () => string,
): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let n = 0;

  function next(): void {
    show(testNotification(n++, cameraId()));
    timer = setTimeout(next, testEvery.get() * 1000);
  }
  function restart(): void {
    clearTimeout(timer);
    n = 0;
    if (debugPanel.get() && testEvery.get() > 0) timer = setTimeout(next, FIRST_MS);
  }
  debugPanel.subscribe(restart);
  testEvery.subscribe(restart);
  restart();
}
