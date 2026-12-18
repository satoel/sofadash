import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { FullKeyboard } from '../components/FullKeyboard';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

const MAX_LENGTH = 24;

export function HouseTileNameScreen({ tileId }: { tileId: string }) {
  const { home, settings, goTo } = useApp();
  const [name, setName] = useState(() => {
    const tiles = settings.get().homeAssistant.tiles || [];
    const tile = tiles.filter(({ id }) => id === tileId)[0];
    return tile ? tile.name : '';
  });

  function save(value: string): void {
    home.editTiles((all) =>
      all.map((tile) => (tile.id === tileId ? { ...tile, name: value.trim() } : tile)),
    );
    goTo({ name: 'house-edit-tile', tileId });
  }

  return (
    <Screen name="house-tile-name" startsOver>
      <ScreenHeader path={trail('Qué se ve en el Inicio')} title={t('¿Cómo se llama?')} />
      <div class="typing">
        <div class="typing__keyboard">
          <div class="typing__text">
            <span class="typing__line">{name}</span>
          </div>
          <FullKeyboard
            onType={(text) => setName((old) => (old + text).slice(0, MAX_LENGTH))}
            onDelete={() => setName((old) => old.slice(0, -1))}
          />
        </div>
        <div class="typing__side">
          {name.trim() && (
            <Action
              id="save"
              title={t('Guardar “{name}”', { name: name.trim() })}
              onPress={() => save(name)}
            />
          )}
          <Action id="automatic" title={t('Nombre automático')} onPress={() => save('')} />
        </div>
      </div>
    </Screen>
  );
}
