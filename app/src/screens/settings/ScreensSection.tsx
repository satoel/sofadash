import { t } from '../../i18n';
import { useApp } from '../../app-context';
import { ScrollArea } from '../../components/ScrollArea';
import { deckPages, MAX_OWN, newOwnId } from '../../navigation/pages';
import { useDeckPages } from '../../navigation/Deck';
import { useStore } from '../../services/store';
import { Action } from './controls';

/** Every screen but Settings, hidden or not, in order. */
export function screenList(screens: Parameters<typeof deckPages>[0]): string[] {
  return deckPages({ ...screens, hidden: [] }, () => true).slice(0, -1);
}

/** The screens beside the home (ADR-017): their order, which show, and the user's own. */
export function ScreensSection() {
  const { settings, goTo } = useApp();
  const { screens } = useStore(settings);
  const { name } = useDeckPages();
  const list = screenList(screens);
  const add = () => {
    const id = newOwnId(screens.own);
    const own = screens.own.concat({
      id,
      name: t('Pantalla {n}', { n: screens.own.length + 1 }),
      layout: null,
      columns: 2,
      modules: ['clock', 'weather', 'house.summary'],
    });
    settings.update('screens', { own });
    goTo({ name: 'screen-menu', id });
  };
  return (
    <ScrollArea>
      {(reveal) => (
        <>
          <h2 class="label">{t('Pantallas')}</h2>
          <p class="settings__note">
            {t('Se pasa de una a otra con ← y → desde el borde, o con las pestañas de abajo.')}
          </p>
          {list.map((id, index) => (
            <Action
              key={id}
              id={`screen:${id}`}
              title={name(id)}
              text={screens.hidden.indexOf(id) >= 0 ? t('Oculta') : undefined}
              value={t('Lugar {n} de {total}', { n: index + 1, total: list.length + 1 })}
              onFocus={reveal}
              onPress={() => goTo({ name: 'screen-menu', id })}
            />
          ))}
          {screens.own.length < MAX_OWN && (
            <Action id="add" title={t('Agregar')} onFocus={reveal} onPress={add} />
          )}
        </>
      )}
    </ScrollArea>
  );
}
