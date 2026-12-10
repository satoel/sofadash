import { useEffect, useState } from 'preact/hooks';

export type BootMark = 'domReady' | 'firstRender' | 'focusReady' | 'sources' | 'apps' | 'house';
export type BootMarks = Readonly<Partial<Record<BootMark, number>>>;

let marks: BootMarks = {};
const listeners = new Set<(marks: BootMarks) => void>();

/** Records, once, how many ms after navigation something happened. */
export function markBoot(mark: BootMark, ms = performance.now()): void {
  if (marks[mark] !== undefined) return;
  marks = { ...marks, [mark]: Math.round(ms) };
  listeners.forEach((listener) => listener(marks));
}

/** Paint timing entries are empty on the TV, so this relies on performance.timing. */
export function watchDomReady(): void {
  const read = () =>
    // Deferred: domContentLoadedEventEnd is only set once every handler has run.
    setTimeout(() => {
      const t = performance.timing;
      markBoot('domReady', t.domContentLoadedEventEnd - t.navigationStart);
    }, 0);
  if (document.readyState === 'complete') read();
  else window.addEventListener('load', read);
}

/** Two frames later, the browser has put the first render on screen. */
export function markAfterPaint(mark: BootMark): void {
  requestAnimationFrame(() => requestAnimationFrame(() => markBoot(mark)));
}

export function useBootMarks(): BootMarks {
  const [value, setValue] = useState(marks);
  useEffect(() => {
    setValue(marks);
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
