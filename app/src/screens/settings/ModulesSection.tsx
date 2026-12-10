import { t, type Text } from '../../i18n';
import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { isModuleId } from '../../services/modules';
import { useStore } from '../../services/store';
import { Action } from './controls';

type Search = 'idle' | 'searching' | 'done' | 'failed';

const RESULT: Record<Search, Text | undefined> = {
  idle: undefined,
  searching: 'Buscando…',
  done: 'Lista actualizada',
  failed: 'TizenBrew no responde',
};

/** Only there if TizenBrew is installed. */
export function ModulesSection() {
  const { apps, openApp } = useApp();
  const list = useStore(apps.store);
  const [search, setSearch] = useState<Search>('idle');

  const result = RESULT[search];

  function find(): void {
    if (search === 'searching') return;
    setSearch('searching');
    apps
      .findModules()
      .then(() => setSearch('done'))
      .catch((error) => {
        console.error('Could not list the TizenBrew modules', error);
        setSearch('failed');
      });
  }

  return (
    <>
      <h2 class="label">{t('Módulos')}</h2>
      {list
        .filter(({ id }) => isModuleId(id))
        .map(({ id, name }) => (
          <Action key={id} id={id} title={name} value={t('Abrir')} onPress={() => openApp(id)} />
        ))}
      <Action
        id="find"
        title={t('Buscar módulos')}
        text={t('Le pide la lista a TizenBrew')}
        value={result && t(result)}
        onPress={find}
      />
      <p class="settings__note">
        {search === 'failed'
          ? t('Abrí TizenBrew una vez desde Todas las apps, volvé y probá de nuevo.')
          : t(
              'Aparecen en Todas las apps. Mantené OK sobre uno para fijarlo en el Inicio u ocultarlo.',
            )}
      </p>
    </>
  );
}
