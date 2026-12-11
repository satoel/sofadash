import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { Card } from '../../components/Card';
import { ScrollArea } from '../../components/ScrollArea';
import { Slider } from '../../components/Slider';
import { t, type Text } from '../../i18n';
import {
  type NotificationSound,
  type Position,
  POSITIONS,
  type Size,
} from '../../services/notifications';
import type { Settings } from '../../services/settings';
import { useStore } from '../../services/store';
import { Action, Toggle } from './controls';
import { Pills } from './Pills';

const POSITION_NAMES: Record<Position, Text> = {
  'top-left': 'Arriba a la izquierda',
  'top-center': 'Arriba al centro',
  'top-right': 'Arriba a la derecha',
  'middle-left': 'Al medio a la izquierda',
  'middle-right': 'Al medio a la derecha',
  'bottom-left': 'Abajo a la izquierda',
  'bottom-center': 'Abajo al centro',
  'bottom-right': 'Abajo a la derecha',
};
const SIZE_NAMES: Array<[Size, Text]> = [
  ['s', 'Chica'],
  ['m', 'Mediana'],
  ['l', 'Grande'],
];
const SOUND_NAMES: Array<[NotificationSound, Text]> = [
  ['ping', 'Ping'],
  ['tv', 'El de la tele'],
  ['none', 'Sin sonido'],
];
const PICK_TITLES = {
  doorbell: 'Timbre',
  doorbellCamera: 'Cámara del timbre',
  alarm: 'Alarma',
} as const;
const SECONDS = [5, 10, 20, null];
const MAX_TRANSPARENCY = 60;

export function NotificationsSection() {
  const { home, notifications, settings, goTo } = useApp();
  const current = useStore(settings).notifications;
  const { status } = useStore(home.store);
  const { enabled, size, position, transparency, seconds, sound, showBell } = current;

  /** Every change shows how it turned out. */
  function change(next: Partial<Settings['notifications']>): void {
    settings.update('notifications', next);
    notifications.show({
      tag: 'preview',
      title: t('Notificaciones'),
      text: t('Así se ve una notificación.'),
      isQuiet: !('sound' in next),
      seconds: settings.get().notifications.seconds === null ? null : 5,
    });
  }

  return (
    <ScrollArea>
      {(reveal) => (
        <>
          <Toggle
            id="enabled"
            title={t('Usar notificaciones')}
            text={t('Sobre cualquier pantalla de {app} y sobre el HDMI con avisos', {
              app: APP_NAME,
            })}
            on={enabled}
            onFocus={reveal}
            onPress={() => {
              settings.update('notifications', { enabled: !enabled });
              if (enabled) notifications.dismiss('preview');
            }}
          />
          {enabled && (
            <>
              <h2 class="label settings__label">{t('Posición')}</h2>
              <div class="positions">
                <div class="positions__screen">
                  {POSITIONS.map((one) => (
                    <Card
                      key={one}
                      id={`position:${one}`}
                      className={`position${one === position ? ' is-on' : ''}`}
                      onFocus={reveal}
                      onPress={() => change({ position: one })}
                    >
                      {null}
                    </Card>
                  ))}
                </div>
                <b class="positions__name">{t(POSITION_NAMES[position])}</b>
              </div>
              <h2 class="label">{t('Tamaño')}</h2>
              <Pills
                name="size"
                options={SIZE_NAMES.map(([value, title]) => ({ value, title: t(title) }))}
                value={size}
                onFocus={reveal}
                onChange={(value) => change({ size: value })}
              />
              <Slider
                id="transparency"
                title={t('Transparencia del fondo')}
                value={transparency}
                min={0}
                max={MAX_TRANSPARENCY}
                step={10}
                text={(value) => `${value} %`}
                onFocus={reveal}
                onChange={(value) => change({ transparency: value })}
              />
              <h2 class="label settings__label">{t('Cuánto duran')}</h2>
              <Pills
                name="seconds"
                options={SECONDS.map((value) => ({
                  value,
                  title: value === null ? t('Hasta cerrarla') : t('{n} s', { n: value }),
                }))}
                value={seconds}
                onFocus={reveal}
                onChange={(value) => change({ seconds: value })}
              />
              <h2 class="label">{t('Sonido')}</h2>
              <Pills
                name="sound"
                options={SOUND_NAMES.map(([value, title]) => ({ value, title: t(title) }))}
                value={sound}
                onFocus={reveal}
                onChange={(value) => change({ sound: value })}
              />
              <Action
                id="try"
                title={t('Probar ahora')}
                onFocus={reveal}
                onPress={() =>
                  notifications.show({
                    tag: 'preview',
                    title: t('Notificaciones'),
                    text: t('Así se ve una notificación.'),
                  })
                }
              />
              {status !== 'off' && (
                <>
                  <h2 class="label settings__label">Home Assistant</h2>
                  <Toggle
                    id="bell"
                    title={t('Las de la campanita de Home Assistant')}
                    on={showBell}
                    onFocus={reveal}
                    onPress={() => settings.update('notifications', { showBell: !showBell })}
                  />
                  <div class="inputs">
                    {(['doorbell', 'doorbellCamera', 'alarm'] as const).map((pick) => {
                      const chosen = current[pick];
                      return (
                        <Action
                          key={pick}
                          id={pick}
                          title={t(PICK_TITLES[pick])}
                          value={chosen ? chosen.name : t('Ninguno')}
                          onFocus={reveal}
                          onPress={() => goTo({ name: 'doorbell', pick })}
                        />
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </ScrollArea>
  );
}
