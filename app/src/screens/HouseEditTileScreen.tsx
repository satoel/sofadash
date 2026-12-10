import { useApp } from '../app-context';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import { moveTile, type Tile } from '../services/home-assistant/tiles';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Action, Choice } from './settings/controls';

export function HouseEditTileScreen({ tileId }: { tileId: string }) {
  const { home, settings, goTo } = useApp();
  const { house } = useStore(home.store);
  const tiles = useStore(settings).homeAssistant.tiles || [];
  const index = tiles.map(({ id }) => id).indexOf(tileId);
  const tile = tiles[index];
  const view = house && house.tiles.filter(({ id }) => id === tileId)[0];

  const change = (part: Partial<Tile>) =>
    home.editTiles((all) => all.map((one) => (one.id === tileId ? { ...one, ...part } : one)));

  return (
    <Screen name="house-edit-tile" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Home Assistant', 'Qué se ve en el Inicio')}
        title={view ? view.title : ''}
      />
      {tile && (
        <div class="menu">
          <Action
            id="entities"
            title={t('Elegir qué incluye')}
            text={t('Con más de uno, se manejan juntos')}
            value={String(tile.entities.length)}
            onPress={() => goTo({ name: 'house-picker', tileId })}
          />
          <Action
            id="name"
            title={t('Nombre')}
            value={tile.name || t('Automático')}
            onPress={() => goTo({ name: 'house-tile-name', tileId })}
          />
          <h2 class="label settings__label">{t('Dónde se ve')}</h2>
          <div class="row menu__row">
            <Choice
              id="place:card"
              title={t('Tarjeta')}
              on={tile.place === 'card'}
              onPress={() => change({ place: 'card' })}
            />
            <Choice
              id="place:chip"
              title={t('Al lado del clima')}
              on={tile.place === 'chip'}
              onPress={() => change({ place: 'chip' })}
            />
          </div>
          {index > 0 && (
            <Action
              id="before"
              title={t('Mover antes')}
              value={t('Lugar {n} de {total}', { n: index + 1, total: tiles.length })}
              onPress={() => home.editTiles((all) => moveTile(all, tileId, -1))}
            />
          )}
          {index < tiles.length - 1 && (
            <Action
              id="after"
              title={t('Mover después')}
              value={t('Lugar {n} de {total}', { n: index + 1, total: tiles.length })}
              onPress={() => home.editTiles((all) => moveTile(all, tileId, 1))}
            />
          )}
          <Action
            id="remove"
            title={t('Quitar del Inicio')}
            onPress={() => {
              home.editTiles((all) => all.filter(({ id }) => id !== tileId));
              goTo({ name: 'house-editor' });
            }}
          />
        </div>
      )}
    </Screen>
  );
}
