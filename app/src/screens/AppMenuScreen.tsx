import { t } from '../i18n';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import type { AppMenuOrigin } from '../routes';
import {
  isHidden as isAppHidden,
  movePinned,
  pinnedApps,
  setHidden,
  setPinned,
} from '../services/dock';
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
  const isHidden = !!app && isAppHidden(list, dock, app);

  const save = (next: typeof dock) => settings.update('dock', next);

  return (
    <Screen name="app-menu" startsOver>
      <ScreenHeader
        path={from === 'home' ? t('Inicio') : t('Todas las apps')}
        title={app ? app.name : appId}
      />
      <div class="menu">
        <Action id="open" title={t('Abrir')} onPress={() => openApp(appId)} />
        {!isHidden && (
          <Action
            id="pin"
            title={isPinned ? t('Quitar del Inicio') : t('Fijar en el Inicio')}
            value={
              isPinned
                ? t('Lugar {n} de {total}', { n: position + 1, total: pinned.length })
                : undefined
            }
            onPress={() => save(setPinned(list, dock, appId, !isPinned))}
          />
        )}
        {isPinned && position > 0 && (
          <Action
            id="left"
            title={t('Mover a la izquierda')}
            onPress={() => save(movePinned(list, dock, appId, -1))}
          />
        )}
        {isPinned && position < pinned.length - 1 && (
          <Action
            id="right"
            title={t('Mover a la derecha')}
            onPress={() => save(movePinned(list, dock, appId, 1))}
          />
        )}
        <Action
          id="icon"
          title={t('Ícono')}
          onPress={() => goTo({ name: 'app-icon', appId, from })}
        />
        <Action
          id="hide"
          title={isHidden ? t('Volver a mostrar') : t('Ocultar')}
          text={isHidden ? undefined : t('La podés volver a mostrar desde Todas las apps')}
          onPress={() => {
            save(setHidden(list, dock, appId, !isHidden));
            goTo({ name: from });
          }}
        />
        <p class="settings__note">ID: {appId}</p>
      </div>
    </Screen>
  );
}
