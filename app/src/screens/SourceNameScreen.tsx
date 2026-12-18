import { t, trail } from '../i18n';
import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Keyboard } from '../components/Keyboard';
import { Screen } from '../navigation/Screen';
import type { SourceMenuOrigin } from '../routes';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

const MAX_LENGTH = 16;

export function SourceNameScreen({ sourceId, from }: { sourceId: string; from: SourceMenuOrigin }) {
  const { settings, goTo } = useApp();
  const [name, setName] = useState('');

  const save = () => {
    const { names } = settings.get().hdmi;
    settings.update('hdmi', { names: { ...names, [sourceId]: name.trim() } });
    goTo({ name: 'source-menu', sourceId, from });
  };

  return (
    <Screen name="source-name" startsOver>
      <ScreenHeader path={trail('Nombre de la entrada')} title={t('¿Cómo se llama?')} />
      <div class="typing">
        <div class="typing__keyboard">
          <div class="typing__text">
            <span class="typing__line">
              {name || <span class="typing__placeholder">{t('Por ejemplo, PS5')}</span>}
            </span>
          </div>
          <Keyboard
            digits
            latin
            onType={(text) => setName((old) => (old + text.toUpperCase()).slice(0, MAX_LENGTH))}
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
