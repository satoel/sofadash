import { t, tName, trail } from '../i18n';
import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { allLayouts } from '../layouts';
import { isOwn, MAX_COLUMNS, MODULES, type OwnScreen } from '../navigation/pages';
import { useDeckPages } from '../navigation/Deck';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Action, Choice, Toggle } from './settings/controls';
import { screenList } from './settings/ScreensSection';

const MODULE_NAMES: Record<string, string> = {
  clock: 'Reloj',
  weather: 'Clima',
  'ha.status': 'Estado de la conexión',
  'house.summary': 'Casa',
  scenes: 'Escenas',
};

function moduleName(id: string): string {
  return MODULE_NAMES[id]
    ? tName(MODULE_NAMES[id])
    : `${t('Apps')} · ${t(id === 'launcher.row' ? 'Filas' : 'Grilla')}`;
}

/** One of the screens: where it goes, whether it shows, and what an own one has. */
export function ScreenMenuScreen({ id }: { id: string }) {
  const { settings, goTo } = useApp();
  const { screens } = useStore(settings);
  const { name } = useDeckPages();
  const list = screenList(screens);
  const at = list.indexOf(id);
  const own = screens.own.filter((one) => one.id === id)[0];
  if (at < 0 || (isOwn(id) && !own)) return null;
  const isHidden = screens.hidden.indexOf(id) >= 0;

  const move = (step: number) => {
    const order = list.slice();
    order.splice(at, 1);
    order.splice(at + step, 0, id);
    settings.update('screens', { order });
  };
  const change = (part: Partial<OwnScreen>) =>
    settings.update('screens', {
      own: screens.own.map((one) => (one.id === id ? { ...one, ...part } : one)),
    });
  const remove = () => {
    settings.update('screens', {
      own: screens.own.filter((one) => one.id !== id),
      hidden: screens.hidden.filter((one) => one !== id),
    });
    goTo({ name: 'settings', section: 'screens' });
  };

  return (
    <Screen name="screen-menu" startsOver>
      <ScreenHeader path={trail('Inicio', 'Ajustes', 'Pantallas')} title={name(id)} />
      <div class="menu menu--wide">
        <ScrollArea>
          {(reveal) => (
            <>
              <h2 class="label">
                {t('Lugar {n} de {total}', { n: at + 1, total: list.length + 1 })}
              </h2>
              <div class="row">
                {at > 0 && (
                  <Action
                    id="earlier"
                    title={t('Mover antes')}
                    onFocus={reveal}
                    onPress={() => move(-1)}
                  />
                )}
                {at < list.length - 1 && (
                  <Action
                    id="later"
                    title={t('Mover después')}
                    onFocus={reveal}
                    onPress={() => move(1)}
                  />
                )}
              </div>
              {id !== 'home' && (
                <Toggle
                  id="hide"
                  title={t('Ocultar')}
                  on={isHidden}
                  onFocus={reveal}
                  onPress={() =>
                    settings.update('screens', {
                      hidden: isHidden
                        ? screens.hidden.filter((one) => one !== id)
                        : screens.hidden.concat(id),
                    })
                  }
                />
              )}
              {own && <OwnParts own={own} change={change} reveal={reveal} />}
              {own && <Action id="delete" title={t('Borrar')} onFocus={reveal} onPress={remove} />}
            </>
          )}
        </ScrollArea>
      </div>
    </Screen>
  );
}

function OwnParts({
  own,
  change,
  reveal,
}: {
  own: OwnScreen;
  change: (part: Partial<OwnScreen>) => void;
  reveal: (node: HTMLElement) => void;
}) {
  const { goTo } = useApp();
  return (
    <>
      <Action
        id="name"
        title={t('Nombre')}
        value={own.name}
        onFocus={reveal}
        onPress={() => goTo({ name: 'screen-name', id: own.id })}
      />
      <h2 class="label settings__label">{t('Layout')}</h2>
      <div class="names">
        <Choice
          id="layout:"
          title={t('Módulos')}
          on={!own.layout}
          onFocus={reveal}
          onPress={() => change({ layout: null })}
        />
        {allLayouts().map((layout) => (
          <Choice
            key={layout.id}
            id={`layout:${layout.id}`}
            title={tName(layout.name)}
            on={own.layout === layout.id}
            onFocus={reveal}
            onPress={() => change({ layout: layout.id })}
          />
        ))}
      </div>
      {!own.layout && (
        <>
          <h2 class="label settings__label">{t('Columnas')}</h2>
          <div class="names">
            {[1, 2, MAX_COLUMNS].map((columns) => (
              <Choice
                key={columns}
                id={`columns:${columns}`}
                title={String(columns)}
                on={own.columns === columns}
                onFocus={reveal}
                onPress={() => change({ columns })}
              />
            ))}
          </div>
          <h2 class="label settings__label">{t('Módulos')}</h2>
          {MODULES.map((module) => {
            const on = own.modules.indexOf(module) >= 0;
            return (
              <Toggle
                key={module}
                id={`module:${module}`}
                title={moduleName(module)}
                on={on}
                onFocus={reveal}
                onPress={() =>
                  change({
                    modules: on
                      ? own.modules.filter((one) => one !== module)
                      : own.modules.concat(module),
                  })
                }
              />
            );
          })}
        </>
      )}
    </>
  );
}
