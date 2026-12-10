import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import type { AppMenuOrigin } from '../routes';
import { movePinned, pinnedApps, setHidden, setPinned } from '../services/dock';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

export function AppMenuScreen({ appId, from }: { appId: string; from: AppMenuOrigin }) {
  const { apps, settings, openApp, goTo } = useApp();
  const list = useStore(apps.store);
  const { dock } = useStore(settings);
  const app = list.filter(({ id }) => id === appId)[0];
  const pinned = pinnedApps(list, dock).map(({ id }) => id);
  const position = pinned.indexOf(appId);
  const isPinned = position >= 0;
  const isHidden = dock.hidden.indexOf(appId) >= 0;

  const save = (next: typeof dock) => settings.update('dock', next);

  return (
    <Screen name="app-menu" startsOver>
      <ScreenHeader
        path={from === 'home' ? 'Inicio' : 'Todas las apps'}
        title={app ? app.name : appId}
      />
      <div class="menu">
        <Action id="open" title="Abrir" onPress={() => openApp(appId)} />
        {!isHidden && (
          <Action
            id="pin"
            title={isPinned ? 'Quitar del Inicio' : 'Fijar en el Inicio'}
            value={isPinned ? `Lugar ${position + 1} de ${pinned.length}` : undefined}
            onPress={() => save(setPinned(list, dock, appId, !isPinned))}
          />
        )}
        {isPinned && position > 0 && (
          <Action
            id="left"
            title="Mover a la izquierda"
            onPress={() => save(movePinned(list, dock, appId, -1))}
          />
        )}
        {isPinned && position < pinned.length - 1 && (
          <Action
            id="right"
            title="Mover a la derecha"
            onPress={() => save(movePinned(list, dock, appId, 1))}
          />
        )}
        <Action
          id="hide"
          title={isHidden ? 'Volver a mostrar' : 'Ocultar'}
          text={isHidden ? undefined : 'La podés volver a mostrar desde Todas las apps'}
          onPress={() => {
            save(setHidden(list, dock, appId, !isHidden));
            goTo({ name: from });
          }}
        />
      </div>
    </Screen>
  );
}
