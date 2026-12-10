import { useApp } from '../app-context';
import { ScrollArea } from '../components/ScrollArea';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { tileText } from '../widgets/entity-text';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

/** The tiles of the home, in order. */
export function HouseEditorScreen() {
  const { home, settings, goTo } = useApp();
  const { house } = useStore(home.store);
  const { tiles } = useStore(settings).homeAssistant;
  return (
    <Screen name="house-editor">
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Home Assistant')}
        title={t('Qué se ve en el Inicio')}
      />
      <ScrollArea>
        {(reveal) => (
          <>
            <Action
              id="add"
              title={t('Agregar')}
              text={t('Luces, interruptores, temperaturas y más')}
              onFocus={reveal}
              onPress={() => goTo({ name: 'house-picker', tileId: null })}
            />
            <h2 class="label settings__label">{t('En el Inicio')}</h2>
            <div class="inputs">
              {(house ? house.tiles : []).map((tile) => (
                <Action
                  key={tile.id}
                  id={`tile:${tile.id}`}
                  title={tile.title}
                  text={
                    tile.entities.length > 1
                      ? t('Grupo de {n}', { n: tile.entities.length })
                      : tileText(tile)
                  }
                  value={t(tile.place === 'card' ? 'Tarjeta' : 'Al lado del clima')}
                  onFocus={reveal}
                  onPress={() => {
                    home.editTiles((all) => all);
                    goTo({ name: 'house-edit-tile', tileId: tile.id });
                  }}
                />
              ))}
            </div>
            {tiles && (
              <Action
                id="automatic"
                title={t('Volver a lo automático')}
                text={t('Borra lo que elegiste')}
                onFocus={reveal}
                onPress={() => settings.update('homeAssistant', { tiles: null })}
              />
            )}
          </>
        )}
      </ScrollArea>
    </Screen>
  );
}
