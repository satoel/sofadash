import { useLayoutEffect, useRef } from 'preact/hooks';
import { useApp } from '../app-context';
import type { Rect } from '../platform';
import { useStore } from '../services/store';

const overlap = (a: Rect, b: Rect) =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;

/**
 * The hole in the page where the TV paints an input. The picture goes over the page, so nothing
 * may be drawn on top of it: for a notification there, the picture goes away.
 */
export function LiveVideo({ sourceId, className }: { sourceId: string; className: string }) {
  const { hdmi, notifications } = useApp();
  const covered = useStore(notifications.covered);
  const hole = useRef<HTMLDivElement>(null);
  const lastRect = useRef('');

  // On every render: whatever moved this also rendered what it lives in.
  useLayoutEffect(() => {
    const { left, top, width, height } = hole.current!.getBoundingClientRect();
    const rect = { left, top, width, height };
    const isCovered = covered.some((one) => overlap(one, rect));
    const key = isCovered ? 'covered' : [left, top, width, height].join();
    if (key === lastRect.current) return;
    lastRect.current = key;
    if (isCovered) hdmi.detach(sourceId);
    else hdmi.attach(sourceId, rect);
  });

  useLayoutEffect(() => () => hdmi.detach(sourceId), []);

  return <div class={className} ref={hole} />;
}
