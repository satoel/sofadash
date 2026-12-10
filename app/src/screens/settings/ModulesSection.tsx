import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { isModuleId } from '../../services/modules';
import { useStore } from '../../services/store';
import { Action } from './controls';

type Search = 'idle' | 'searching' | 'done' | 'failed';

const RESULT: Record<Search, string | undefined> = {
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
      <h2 class="label">Módulos</h2>
      {list
        .filter(({ id }) => isModuleId(id))
        .map(({ id, name }) => (
          <Action key={id} id={id} title={name} value="Abrir" onPress={() => openApp(id)} />
        ))}
      <Action
        id="find"
        title="Buscar módulos"
        text="Le pide la lista a TizenBrew"
        value={RESULT[search]}
        onPress={find}
      />
      <p class="settings__note">
        {search === 'failed'
          ? 'Abrí TizenBrew una vez desde Todas las apps, volvé y probá de nuevo.'
          : 'Aparecen en Todas las apps. Mantené OK sobre uno para fijarlo en el Inicio u ocultarlo.'}
      </p>
    </>
  );
}
