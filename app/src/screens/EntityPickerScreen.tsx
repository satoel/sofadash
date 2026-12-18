import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { t } from '../i18n';
import { Screen } from '../navigation/Screen';
import type { CatalogEntry } from '../services/home-assistant/catalog';
import type { Named } from '../services/settings';
import { ScreenHeader } from './ScreenHeader';
import { Choice } from './settings/controls';

/** One entity of Home Assistant, or none, from those `isListed` lets through. */
export function EntityPickerScreen(props: {
  name: string;
  path: string;
  title: string;
  isListed(id: string): boolean;
  chosen: Named | null;
  onChoose(named: Named | null): void;
}) {
  const { home } = useApp();
  const { chosen, onChoose } = props;
  const [all, setAll] = useState<CatalogEntry[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    home.catalog(props.isListed).then(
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

  return (
    <Screen name={props.name} startsOver>
      <ScreenHeader path={props.path} title={props.title} />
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
              onPress={() => onChoose(null)}
            />
            {(all || []).map(({ id, name, area }) => (
              <Choice
                key={id}
                id={id}
                title={name}
                text={area}
                on={!!chosen && chosen.id === id}
                onFocus={reveal}
                onPress={() => onChoose({ id, name })}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </Screen>
  );
}
