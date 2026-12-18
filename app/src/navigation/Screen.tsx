import {
  doesFocusableExist,
  FocusContext,
  getCurrentFocusKey,
  setFocus,
  useFocusable,
} from '@noriginmedia/norigin-spatial-navigation';
import { type ComponentChildren, createContext } from 'preact';
import { useContext, useEffect, useMemo } from 'preact/hooks';
import { readJson, writeJson } from '../services/storage';
import { DeckContext } from './pages';

/** How long the other cards leave the focus to the one that had it last time. */
const WAIT_FOR_WANTED_MS = 300;

interface ScreenState {
  name: string;
  groupKey: string;
  /** The card that had the focus last time, until it gets it back or takes too long to show up. */
  wanted: string | undefined;
  /** Some card already took the initial focus. */
  claimed: boolean;
  /** The tab that had the focus on the screen before, to keep it there. */
  tab?: string | null;
}

/** Last focused card of each screen. Kept across restarts so the app reopens where it was. */
const lastFocus = readJson<Record<string, string>>('focus', {});

export const ScreenContext = createContext<ScreenState>({
  name: '',
  groupKey: '',
  wanted: undefined,
  claimed: true,
});

let heldTab: string | null = null;

/** After OK on a tab, the next screen leaves the focus on its tabs. */
export function holdFocus(tab: string): void {
  heldTab = tab;
}

export function rememberFocus(screen: string, focusKey: string): void {
  if (lastFocus[screen] === focusKey) return;
  lastFocus[screen] = focusKey;
  writeJson('focus', lastFocus);
}

/**
 * Cards may register after their screen asked for the focus (effects can run in either order, and
 * lists arrive late), so each one checks whether the focus is waiting for somebody to take it.
 */
export function useInitialFocus(focusKey: string): void {
  const screen = useContext(ScreenContext);
  useEffect(() => {
    const current = getCurrentFocusKey();
    const isWanted = screen.wanted === focusKey;
    const isNowhere = current === screen.groupKey || !doesFocusableExist(current);
    if (!isWanted && (screen.wanted || screen.claimed || !isNowhere)) return;
    screen.claimed = true;
    if (isWanted) screen.wanted = undefined;
    setFocus(focusKey);
  }, []);
}

interface ScreenProps {
  name: string;
  /** For menus: always opens on its first card, never on a risky one picked last time. */
  startsOver?: boolean;
  /** The card that takes the focus when the one that had it is gone. Otherwise, the first one. */
  fallback?: string;
  children: ComponentChildren;
}

/**
 * Every focusable of a screen hangs from this single group, so moving around depends only on
 * where things are drawn, whatever the theme's layout.
 */
export function Screen({ name, startsOver, fallback, children }: ScreenProps) {
  // In the deck, the arrows that leave the screen go on to the one beside it (ADR-017).
  const inDeck = !!useContext(DeckContext);
  const group = useFocusable<object, HTMLDivElement>({
    focusKey: `screen:${name}`,
    isFocusBoundary: !inDeck,
  });
  const state = useMemo<ScreenState>(() => {
    const tab = heldTab;
    heldTab = null;
    return {
      name,
      groupKey: group.focusKey,
      wanted: startsOver || tab ? undefined : lastFocus[name],
      claimed: !!tab,
      tab,
    };
  }, []);
  useEffect(() => {
    if (state.tab) {
      const keys = [`${name}:tab:${state.tab}`, `deck:tab:${state.tab}`].filter(doesFocusableExist);
      return void setFocus(keys[0] || group.focusKey);
    }
    const stopWanting = () => {
      state.wanted = undefined;
      if (state.claimed) return;
      const key = `${name}:${fallback}`;
      setFocus(fallback && doesFocusableExist(key) ? key : group.focusKey);
    };
    if (!state.wanted) stopWanting();
    const timer = setTimeout(stopWanting, WAIT_FOR_WANTED_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <ScreenContext.Provider value={state}>
      <FocusContext.Provider value={group.focusKey}>
        <div ref={group.ref} class={`screen screen--${name}`}>
          {children}
        </div>
      </FocusContext.Provider>
    </ScreenContext.Provider>
  );
}
