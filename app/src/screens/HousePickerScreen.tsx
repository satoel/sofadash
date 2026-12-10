import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { ScrollArea } from '../components/ScrollArea';
import { t, type Text, trail } from '../i18n';
import { FocusGroup } from '../navigation/FocusGroup';
import { Screen } from '../navigation/Screen';
import { type CatalogEntry, CATEGORIES, type Category } from '../services/home-assistant/catalog';
import { newTile } from '../services/home-assistant/tiles';
import { ScreenHeader } from './ScreenHeader';
import { Action, Choice } from './settings/controls';

/** More than this is slow to draw, and hopeless to go through with a remote. */
const MAX_SHOWN = 90;

const TITLES: Record<Category, Text> = {
  lights: 'Luces',
  switches: 'Interruptores',
  climate: 'Clima y ventilación',
  readings: 'Temperatura y humedad',
  doors: 'Puertas y movimiento',
  covers: 'Persianas',
  locks: 'Cerraduras',
  cameras: 'Cámaras',
  actions: 'Escenas y acciones',
  others: 'Otros sensores',
};

/** Chooses what goes in a tile. Without one, it is for new ones. */
export function HousePickerScreen({ tileId }: { tileId: string | null }) {
  const { home, settings, goTo } = useApp();
  const [catalog, setCatalog] = useState<CatalogEntry[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [category, setCategory] = useState<Category | null>(null);
  const [chosen, setChosen] = useState<string[]>(() => {
    const tile = (settings.get().homeAssistant.tiles || []).filter(({ id }) => id === tileId)[0];
    return tile ? tile.entities : [];
  });

  useEffect(() => {
    let current = true;
    home.catalog().then(
      (entries) => current && setCatalog(entries),
      (error) => {
        console.error('Could not read the catalog of the house', error);
        if (current) setHasFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, []);

  const toggle = (id: string) =>
    setChosen((old) => (old.indexOf(id) >= 0 ? old.filter((one) => one !== id) : old.concat(id)));

  function add(groups: string[][]): void {
    home.editTiles((tiles) => tiles.concat(groups.map(newTile)));
    goTo({ name: 'house-editor' });
  }

  function save(): void {
    home.editTiles((tiles) =>
      tiles.map((tile) => (tile.id === tileId ? { ...tile, entities: chosen } : tile)),
    );
    goTo({ name: 'house-edit-tile', tileId: tileId! });
  }

  const shownCategories = CATEGORIES.filter((one) =>
    (catalog || []).some((entry) => entry.category === one),
  );
  const current = category || shownCategories[0];
  const entries = (catalog || []).filter((entry) => entry.category === current);

  return (
    <Screen name="house-picker" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Home Assistant', 'Qué se ve en el Inicio')}
        title={t('Elegí qué mostrar')}
      />
      {!catalog && (
        <p class="settings__note">
          {t(hasFailed ? 'No se pudo leer la lista de Home Assistant.' : 'Cargando…')}
        </p>
      )}
      {catalog && current && (
        <div class="settings">
          <FocusGroup focusKey="house-picker:menu" className="settings__menu picker__menu">
            {shownCategories.map((one) => (
              <Card
                key={one}
                id={`category:${one}`}
                className={`settings__section${one === current ? ' is-current' : ''}`}
                onFocus={() => setCategory(one)}
              >
                {t(TITLES[one])}
              </Card>
            ))}
            {chosen.length > 0 && (
              <div class="picker__done">
                {tileId !== null ? (
                  <Action id="save" title={t('Guardar')} onPress={save} />
                ) : (
                  <>
                    <Action
                      id="add"
                      title={chosen.length > 1 ? t('Agregar juntos') : t('Agregar')}
                      onPress={() => add([chosen])}
                    />
                    {chosen.length > 1 && (
                      <Action
                        id="add-each"
                        title={t('Agregar por separado')}
                        onPress={() => add(chosen.map((id) => [id]))}
                      />
                    )}
                  </>
                )}
              </div>
            )}
          </FocusGroup>
          <FocusGroup focusKey="house-picker:list" className="settings__content" key={current}>
            <ScrollArea>
              {(reveal) => (
                <div class="picker">
                  {entries.slice(0, MAX_SHOWN).map(({ id, name, area }) => (
                    <Choice
                      key={id}
                      id={`entity:${id}`}
                      title={name}
                      text={area || id}
                      on={chosen.indexOf(id) >= 0}
                      onFocus={reveal}
                      onPress={() => toggle(id)}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          </FocusGroup>
        </div>
      )}
    </Screen>
  );
}
