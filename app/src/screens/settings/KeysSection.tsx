import { t, type Text } from '../../i18n';
import { useApp } from '../../app-context';
import { COLOR_KEYS, type ColorKey, shortcutTitle } from '../../services/shortcuts';
import { useStore } from '../../services/store';
import { Action } from './controls';

export const KEY_NAMES: Record<ColorKey, Text> = {
  red: 'Roja',
  green: 'Verde',
  yellow: 'Amarilla',
  blue: 'Azul',
};

export function KeysSection() {
  const { apps, settings, goTo } = useApp();
  const { keys } = useStore(settings);
  const list = useStore(apps.store);
  return (
    <>
      <h2 class="label">{t('En el Inicio')}</h2>
      {COLOR_KEYS.map((color) => (
        <div class={`color-key color-key--${color}`} key={color}>
          <Action
            id={`key:${color}`}
            title={t(KEY_NAMES[color])}
            value={shortcutTitle(keys[color], list)}
            onPress={() => goTo({ name: 'color-key', color })}
          />
        </div>
      ))}
      <p class="settings__note">
        {t('Son atajos: todo se puede hacer también con flechas, OK y Back.')}
      </p>
    </>
  );
}
