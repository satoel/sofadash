import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import type { CatalogEntry } from '../services/home-assistant/catalog';
import { domainOf, isAlarm, isDoorbell } from '../services/home-assistant/entities';
import type { Named } from '../services/settings';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Choice } from './settings/controls';

const isCamera = (id: string) => domainOf(id) === 'camera';

const PICKS = {
  doorbell: { title: 'Timbre', isListed: isDoorbell },
  doorbellCamera: { title: 'Cámara del timbre', isListed: isCamera },
  alarm: { title: 'Alarma', isListed: isAlarm },
} as const;

/** Chooses what rings, the camera to show then, or the alarm. */
export function DoorbellScreen({ pick }: { pick: keyof typeof PICKS }) {
  const { home, settings, goTo } = useApp();
  const chosen = useStore(settings).notifications[pick];
  const [all, setAll] = useState<CatalogEntry[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    home.catalog(PICKS[pick].isListed).then(
      (entries) => isCurrent && setAll(entries),
      (error) => {
        console.error('Could not read the list', error);
        if (isCurrent) setHasFailed(true);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  function choose(named: Named | null): void {
    settings.update('notifications', { [pick]: named });
    goTo({ name: 'settings', section: 'notifications' });
  }

  return (
    <Screen name="doorbell" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Notificaciones')}
        title={t(PICKS[pick].title)}
      />
      {!all && (
        <p class="settings__note">
          {t(hasFailed ? 'No se pudo leer la lista de Home Assistant.' : 'Cargando…')}
        </p>
      )}
      <ScrollArea>
        {(reveal) => (
          <div class="names">
            <Choice
              id="none"
              title={t('Ninguno')}
              on={!chosen}
              onFocus={reveal}
              onPress={() => choose(null)}
            />
            {(all || []).map(({ id, name, area }) => (
              <Choice
                key={id}
                id={id}
                title={name}
                text={area}
                on={!!chosen && chosen.id === id}
                onFocus={reveal}
                onPress={() => choose({ id, name })}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </Screen>
  );
}
