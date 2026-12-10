const [LEFT, UP, RIGHT, DOWN] = [37, 38, 39, 40];

/** Only arrows, which every remote has. Harmless on the way: they just move the focus. */
const COMBO = [UP, UP, DOWN, DOWN, LEFT, RIGHT, LEFT, RIGHT];
const MAX_PAUSE_MS = 2000;

/** Calls back whenever the combo is entered, on any screen. */
export function listenDebugCombo(onCombo: () => void): () => void {
  let recent: number[] = [];
  let lastAt = 0;

  const onKeyDown = ({ keyCode }: KeyboardEvent) => {
    const now = Date.now();
    if (now - lastAt > MAX_PAUSE_MS) recent = [];
    lastAt = now;
    recent = recent.concat(keyCode).slice(-COMBO.length);
    if (recent.join() !== COMBO.join()) return;
    recent = [];
    onCombo();
  };

  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
