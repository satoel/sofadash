import { useLayoutEffect, useRef } from 'preact/hooks';
import { useApp } from '../app-context';

/**
 * The hole in the page where the TV paints an input. The picture goes over the page, so nothing
 * may be drawn on top of it.
 */
export function LiveVideo({ sourceId, className }: { sourceId: string; className: string }) {
  const { hdmi } = useApp();
  const hole = useRef<HTMLDivElement>(null);
  const lastRect = useRef('');

  // On every render: whatever moved this also rendered what it lives in.
  useLayoutEffect(() => {
    const { left, top, width, height } = hole.current!.getBoundingClientRect();
    const key = [left, top, width, height].join();
    if (key === lastRect.current) return;
    lastRect.current = key;
    hdmi.attach(sourceId, { left, top, width, height });
  });

  useLayoutEffect(() => () => hdmi.detach(sourceId), []);

  return <div class={className} ref={hole} />;
}
