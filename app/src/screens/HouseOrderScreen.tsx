import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import type { CatalogEntry } from '../services/home-assistant/catalog';
import { domainOf } from '../services/home-assistant/entities';
import { roomNames } from '../services/home-assistant/rooms';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Choice } from './settings/controls';

interface Option {
  id: string;
  name: string;
  text: string;
}

const OPTIONS: Record<'scenes' | 'rooms', (catalog: CatalogEntry[]) => Option[]> = {
  scenes: (catalog) =>
    catalog
      .filter(({ id }) => domainOf(id) === 'scene')
      .map(({ id, name, area }) => ({ id, name, text: area })),
  rooms: (catalog) =>
    roomNames(catalog).map(({ id, name }) => ({ id, name: name || t('Otros'), text: '' })),
};

/** Chooses the scenes of the home, or the rooms. They show in the order they were chosen. */
export function HouseOrderScreen({ pick }: { pick: 'scenes' | 'rooms' }) {
  const { home, settings } = useApp();
  const { house } = useStore(home.store);
  const saved = useStore(settings).homeAssistant[pick];
  const [all, setAll] = useState<Option[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const automatic =
    pick === 'rooms' ? all || [] : house ? house.scenes : ([] as Array<{ id: string }>);
  const chosen = saved || automatic.map(({ id }) => id);

  useEffect(() => {
    let isCurrent = true;
    home.catalog().then(
      (catalog) => isCurrent && setAll(OPTIONS[pick](catalog)),
      (error) => {
        console.error(`Could not read the ${pick}`, error);
        if (isCurrent) setHasFailed(true);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  const toggle = (id: string) =>
    settings.update('homeAssistant', {
      [pick]: chosen.indexOf(id) >= 0 ? chosen.filter((one) => one !== id) : chosen.concat(id),
    });

  return (
    <Screen name={`house-${pick}`} startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Home Assistant')}
        title={t(pick === 'rooms' ? 'Elegir ambientes' : 'Elegir escenas')}
      />
      {!all && (
        <p class="settings__note">
          {t(hasFailed ? 'No se pudo leer la lista de Home Assistant.' : 'Cargando…')}
        </p>
      )}
      <ScrollArea>
        {(reveal) => (
          <div class="names">
            {(all || []).map(({ id, name, text }) => {
              const place = chosen.indexOf(id);
              return (
                <Choice
                  key={id}
                  id={`one:${id}`}
                  title={name}
                  text={
                    place >= 0
                      ? t('Lugar {n} de {total}', { n: place + 1, total: chosen.length })
                      : text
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
