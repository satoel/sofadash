import { t, trail } from '../i18n';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import type { SourceMenuOrigin } from '../routes';
import { NAME_SHORTCUTS, sourceName } from '../services/source-names';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Action, Choice, Toggle } from './settings/controls';

export function SourceMenuScreen({ sourceId, from }: { sourceId: string; from: SourceMenuOrigin }) {
  const { hdmi, settings, goTo } = useApp();
  const { names, hidden } = useStore(settings).hdmi;
  const source = useStore(hdmi.store).sources.filter(({ id }) => id === sourceId)[0];
  if (!source) return null;

  const name = names[sourceId];
  const isHidden = hidden.indexOf(sourceId) >= 0;
  const setName = (value: string) =>
    settings.update('hdmi', { names: { ...names, [sourceId]: value } });

  return (
    <Screen name="source-menu" startsOver>
      <ScreenHeader
        path={from === 'home' ? t('Inicio') : trail('Inicio', 'Ajustes', 'Entradas HDMI')}
        title={sourceName(source, names)}
      />
      <div class="menu menu--wide">
        <h2 class="label">{t('Nombre')}</h2>
        <div class="names">
          {NAME_SHORTCUTS.map((shortcut) => (
            <Choice
              key={shortcut}
              id={`name:${shortcut}`}
              title={shortcut}
              on={name === shortcut}
              onPress={() => setName(shortcut)}
            />
          ))}
        </div>
        <Action
          id="custom"
          title={t('Otro nombre')}
          value={name && NAME_SHORTCUTS.indexOf(name) < 0 ? name : undefined}
          onPress={() => goTo({ name: 'source-name', sourceId, from })}
        />
        <Action id="reset" title={t('Sin nombre')} onPress={() => setName('')} />
        <h2 class="label settings__label">{t('Inicio')}</h2>
        <Toggle
          id="visible"
          title={t('Mostrar en el Inicio')}
          text={t('Aparece desde la primera vez que tiene señal')}
          on={!isHidden}
          onPress={() =>
            settings.update('hdmi', {
              hidden: isHidden ? hidden.filter((id) => id !== sourceId) : hidden.concat(sourceId),
            })
          }
        />
      </div>
    </Screen>
  );
}
