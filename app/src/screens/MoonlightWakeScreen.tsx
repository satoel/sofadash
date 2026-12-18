import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import type { CatalogEntry } from '../services/home-assistant/catalog';
import { isWaker } from '../services/moonlight/pc';
import type { Named } from '../services/settings';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Choice } from './settings/controls';

/** Chooses what, in Home Assistant, turns the PC on: Wake on LAN, a switch or a script. */
export function MoonlightWakeScreen() {
  const { home, settings, goTo } = useApp();
  const chosen = useStore(settings).moonlight.wake;
  const [all, setAll] = useState<CatalogEntry[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    home.catalog(isWaker).then(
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
    settings.update('moonlight', { wake: named });
    goTo({ name: 'settings', section: 'moonlight' });
  }

  return (
    <Screen name="moonlight-wake" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Moonlight')}
        title={t('Botón para prender la PC')}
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
