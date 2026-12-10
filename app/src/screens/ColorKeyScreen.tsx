import { t, trail } from '../i18n';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import { useReveal } from '../navigation/useReveal';
import { visibleApps } from '../services/dock';
import { appShortcut, type ColorKey, SHORTCUTS } from '../services/shortcuts';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';
import { Choice } from './settings/controls';
import { KEY_NAMES } from './settings/KeysSection';

export function ColorKeyScreen({ color }: { color: ColorKey }) {
  const { apps, settings, goTo } = useApp();
  const { keys, dock } = useStore(settings);
  const list = useStore(apps.store);
  const { viewport, reveal, style } = useReveal('y', 24);
  const groups = [
    { title: t('Qué hace'), options: SHORTCUTS.map(({ id, title }) => ({ id, title: t(title) })) },
    {
      title: t('Abrir una app'),
      options: visibleApps(list, dock).map(({ id, name }) => ({
        id: appShortcut(id),
        title: name,
      })),
    },
  ];

  return (
    <Screen name="color-key" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Teclas de colores')}
        title={t('Tecla {color}', { color: t(KEY_NAMES[color]).toLowerCase() })}
      />
      <div class="shortcuts" ref={viewport}>
        <div class="shortcuts__strip" style={style}>
          {groups.map(({ title, options }) => (
            <section key={title}>
              <h2 class="label settings__label">{title}</h2>
              <div class="names">
                {options.map((option) => (
                  <Choice
                    key={option.id}
                    id={option.id}
                    title={option.title}
                    on={keys[color] === option.id}
                    onFocus={reveal}
                    onPress={() => {
                      settings.update('keys', { [color]: option.id });
                      goTo({ name: 'settings', section: 'keys' });
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Screen>
  );
}
