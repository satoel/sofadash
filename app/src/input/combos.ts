const [LEFT, UP, RIGHT, DOWN] = [37, 38, 39, 40];

// Only arrows, which every remote has. Harmless on the way: they just move the focus.
export const DEBUG_COMBO = [UP, UP, DOWN, DOWN, LEFT, RIGHT, LEFT, RIGHT];
/** The same one upside down. */
export const RESET_THEME_COMBO = [DOWN, DOWN, UP, UP, RIGHT, LEFT, RIGHT, LEFT];

const MAX_PAUSE_MS = 2000;

/** Calls back whenever the combo is entered, on any screen. */
export function listenCombo(combo: number[], onCombo: () => void): () => void {
  let recent: number[] = [];
  let lastAt = 0;

  const onKeyDown = ({ keyCode }: KeyboardEvent) => {
    const now = Date.now();
    if (now - lastAt > MAX_PAUSE_MS) recent = [];
    lastAt = now;
    recent = recent.concat(keyCode).slice(-combo.length);
    if (recent.join() !== combo.join()) return;
    recent = [];
    onCombo();
  };

  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
