import { t, trail } from '../i18n';
import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Keyboard } from '../components/Keyboard';
import { Screen } from '../navigation/Screen';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

const MAX_LENGTH = 20;

/** The name of one of the user's own screens, as its tab shows it. */
export function ScreenNameScreen({ id }: { id: string }) {
  const { settings, goTo } = useApp();
  const [name, setName] = useState('');

  const save = () => {
    const { own } = settings.get().screens;
    settings.update('screens', {
      own: own.map((one) => (one.id === id ? { ...one, name: name.trim() } : one)),
    });
    goTo({ name: 'screen-menu', id });
  };

  return (
    <Screen name="screen-name" startsOver>
      <ScreenHeader path={trail('Ajustes', 'Pantallas')} title={t('¿Cómo se llama?')} />
      <div class="typing">
        <div class="typing__keyboard">
          <div class="typing__text">
            <span class="typing__line">{name}</span>
          </div>
          <Keyboard
            digits
            latin
            onType={(text) => setName((old) => (old + text).slice(0, MAX_LENGTH))}
            onDelete={() => setName((old) => old.slice(0, -1))}
          />
        </div>
        <div class="typing__side">
          {name.trim() && (
            <Action id="save" title={t('Guardar “{name}”', { name: name.trim() })} onPress={save} />
          )}
        </div>
      </div>
    </Screen>
  );
}
