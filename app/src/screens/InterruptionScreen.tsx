import { useEffect } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { LiveVideo } from '../components/LiveVideo';
import { t } from '../i18n';
import { Screen } from '../navigation/Screen';
import type { Interruption } from '../services/interruptions';
import { sourceName } from '../services/source-names';
import { useStore } from '../services/store';
import { CameraScreen } from './CameraScreen';

/**
 * What brought the app back from an input in direct mode: the camera big, and the input in a box.
 * OK goes back to the input; Back stays.
 */
export function InterruptionScreen({ sourceId, notification }: Interruption) {
  const { hdmi, home, notifications, settings, openSource } = useApp();
  const { names } = useStore(settings).hdmi;
  // Until the inputs are read again, if the TV closed the page meanwhile.
  const { sources, fresh } = useStore(hdmi.store);
  const { title, text, cameraId } = notification;
  const source = sources.filter(({ id }) => id === sourceId)[0];

  useEffect(() => {
    if (cameraId) home.watchCamera(cameraId);
    notifications.chime();
  }, []);

  return (
    <Screen name="interruption">
      <div class="interruption">
        {cameraId && <CameraScreen entityId={cameraId} />}
        <div class="interruption__words">
          <b>{title}</b>
          {text && <span>{text}</span>}
        </div>
        <LiveVideo key={String(fresh)} sourceId={sourceId} className="interruption__input" />
        <Card
          id="back"
          className="pill interruption__back"
          onPress={() => openSource(sourceId, true)}
        >
          {t('Volver a {name}', { name: source ? sourceName(source, names) : sourceId })}
        </Card>
      </div>
    </Screen>
  );
}
