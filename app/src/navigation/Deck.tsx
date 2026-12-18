import { FocusContext, useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';
import { useContext } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { tName } from '../i18n';
import type { SettingsSection } from '../routes';
import { hasRooms } from '../services/home-assistant/rooms';
import { useStore } from '../services/store';
import { besides, DeckContext, type DeckValue, deckPages, isOwn, routeOf } from './pages';
import { FocusGroup } from './FocusGroup';
import { holdFocus, ScreenContext } from './Screen';

const NAMES: Record<string, string> = {
  home: 'Inicio',
  apps: 'Apps',
  house: 'Casa',
  games: 'Juegos de la PC',
  settings: 'Ajustes',
};

/** The screens that can be shown now, in order, and what each one is called. */
export function useDeckPages(): Pick<DeckValue, 'pages' | 'name'> {
  const { home, jellyfin, moonlight, settings } = useApp();
  const choices = useStore(settings);
  const can: Record<string, boolean> = {
    house: hasRooms(useStore(home.store), choices),
    jellyfin: useStore(jellyfin.store).status !== 'off',
    games: useStore(moonlight.store).status !== 'off',
  };
  const { own } = choices.screens;
  return {
    pages: deckPages(choices.screens, (id) => can[id] !== false),
    name(id) {
      const mine = own.filter((one) => one.id === id)[0];
      return mine ? mine.name : tName(NAMES[id] || 'Jellyfin');
    },
  };
}

/**
 * Inicio, Apps, Casa and the rest, side by side (ADR-017). An arrow that leaves a screen goes on
 * to the next one, and the tabs show where each one is.
 */
export function Deck({
  page,
  section,
  children,
}: {
  page: string;
  section: SettingsSection;
  children: ComponentChildren;
}) {
  const { goTo } = useApp();
  const value: DeckValue = {
    ...useDeckPages(),
    current: page,
    go: (id) => goTo(routeOf(id, section)),
  };
  const group = useFocusable<object, HTMLDivElement>({
    focusKey: 'deck',
    isFocusBoundary: true,
    nextFocusResolver(direction, from, siblings) {
      const { pages, current, go } = value;
      if (direction === 'left' || direction === 'right') {
        const next = besides(pages, current, direction === 'left' ? -1 : 1);
        if (next) {
          if (from === 'deck:tabs') holdFocus(next);
          go(next);
        }
        return null;
      }
      const to = direction === 'down' ? 'deck:tabs' : `screen:`;
      return (
        siblings.filter(({ focusKey }) => focusKey !== from && focusKey.indexOf(to) === 0)[0] ||
        null
      );
    },
  });
  // Inicio and the user's own screens have the tabs in their layout.
  const hasBar = page !== 'home' && !isOwn(page);
  const arrows = [-1, 1].map((step) => besides(value.pages, page, step));
  return (
    <DeckContext.Provider value={value}>
      <FocusContext.Provider value={group.focusKey}>
        <div ref={group.ref} class={`deck${hasBar ? ' deck--bar' : ''}`}>
          {/* Before the screen, so that its tabs are there when the screen looks for them. */}
          {hasBar && (
            <ScreenContext.Provider
              value={{ name: 'deck', groupKey: '', wanted: undefined, claimed: true }}
            >
              <FocusGroup focusKey="deck:tabs" className="deck__bar">
                <Tabs />
              </FocusGroup>
            </ScreenContext.Provider>
          )}
          {children}
          {arrows.map(
            (id, index) =>
              id && (
                <div key={id} class={`deck__arrow deck__arrow--${index ? 'right' : 'left'}`}>
                  <b>{index ? '›' : '‹'}</b>
                  <span>{value.name(id)}</span>
                </div>
              ),
          )}
        </div>
      </FocusContext.Provider>
    </DeckContext.Provider>
  );
}

/** One tab for each screen, with the one on view marked. OK goes there and stays on the tabs. */
export function Tabs() {
  const deck = useContext(DeckContext);
  if (!deck) return null;
  return (
    <div class="tabs">
      {deck.pages.map((id) => (
        <Card
          key={id}
          id={`tab:${id}`}
          className={`tab${id === deck.current ? ' is-current' : ''}`}
          onPress={() => {
            if (id === deck.current) return;
            holdFocus(id);
            deck.go(id);
          }}
        >
          {deck.name(id)}
        </Card>
      ))}
    </div>
  );
}
