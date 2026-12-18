import { useApp } from '../app-context';
import { t, trail } from '../i18n';
import { domainOf, isAlarm, isDoorbell } from '../services/home-assistant/entities';
import { useStore } from '../services/store';
import { EntityPickerScreen } from './EntityPickerScreen';

const isCamera = (id: string) => domainOf(id) === 'camera';

const PICKS = {
  doorbell: { title: 'Timbre', isListed: isDoorbell },
  doorbellCamera: { title: 'Cámara del timbre', isListed: isCamera },
  alarm: { title: 'Alarma', isListed: isAlarm },
} as const;

/** Chooses what rings, the camera to show then, or the alarm. */
export function DoorbellScreen({ pick }: { pick: keyof typeof PICKS }) {
  const { settings, goTo } = useApp();
  const chosen = useStore(settings).notifications[pick];
  return (
    <EntityPickerScreen
      name="doorbell"
      path={trail('Inicio', 'Ajustes', 'Notificaciones')}
      title={t(PICKS[pick].title)}
      isListed={PICKS[pick].isListed}
      chosen={chosen}
      onChoose={(named) => {
        settings.update('notifications', { [pick]: named });
        goTo({ name: 'settings', section: 'notifications' });
      }}
    />
  );
}
