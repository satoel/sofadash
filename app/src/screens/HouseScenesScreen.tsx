import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import type { CatalogEntry } from '../services/home-assistant/catalog';
import { domainOf } from '../services/home-assistant/entities';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Choice } from './settings/controls';

/** Chooses the scenes of the home. They show in the order they were chosen. */
export function HouseScenesScreen() {
  const { home, settings } = useApp();
  const { house } = useStore(home.store);
  const { scenes } = useStore(settings).homeAssistant;
  const [all, setAll] = useState<CatalogEntry[] | null>(null);
  const chosen = scenes || (house ? house.scenes.map(({ id }) => id) : []);

  useEffect(() => {
    let current = true;
    home.catalog().then(
      (entries) => current && setAll(entries.filter(({ id }) => domainOf(id) === 'scene')),
      (error) => console.error('Could not read the scenes', error),
    );
    return () => {
      current = false;
    };
  }, []);

  const toggle = (id: string) =>
    settings.update('homeAssistant', {
      scenes: chosen.indexOf(id) >= 0 ? chosen.filter((one) => one !== id) : chosen.concat(id),
    });

  return (
    <Screen name="house-scenes" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Home Assistant')}
        title={t('Elegir escenas')}
      />
      {!all && <p class="settings__note">{t('Cargando…')}</p>}
      <ScrollArea>
        {(reveal) => (
          <div class="names">
            {(all || []).map(({ id, name, area }) => {
              const place = chosen.indexOf(id);
              return (
                <Choice
                  key={id}
                  id={id}
                  title={name}
                  text={
                    place >= 0
                      ? t('Lugar {n} de {total}', { n: place + 1, total: chosen.length })
                      : area
                  }
                  on={place >= 0}
                  onFocus={reveal}
                  onPress={() => toggle(id)}
                />
              );
            })}
          </div>
        )}
      </ScrollArea>
    </Screen>
  );
}
