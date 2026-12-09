import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { useApp } from '../app-context';
import type { VideoSource } from '../platform';
import { useStore } from '../services/store';
import { Card } from './Card';
import { Icon } from './Icon';

/** The TV paints the video over the page, so nothing may be drawn on top of it. */
export function SourceTile({ source }: { source: VideoSource }) {
  const { hdmi, openSource } = useApp();
  const { liveId, fresh, soundOn } = useStore(hdmi.store);
  const video = useRef<HTMLDivElement>(null);
  const lastRect = useRef('');
  const live = fresh && liveId === source.id;

  // On every render: whatever moved this card also rendered the row it lives in.
  useLayoutEffect(() => {
    if (!live || !video.current) return;
    const { left, top, width, height } = video.current.getBoundingClientRect();
    const key = [left, top, width, height].join();
    if (key === lastRect.current) return;
    lastRect.current = key;
    hdmi.attach(source.id, { left, top, width, height });
  });

  useLayoutEffect(() => {
    if (!live) return;
    return () => {
      lastRect.current = '';
      hdmi.detach(source.id);
    };
  }, [live, source.id]);

  useEffect(() => () => hdmi.setFocus(null), []);

  return (
    <Card
      id={`source:${source.id}`}
      className={`source${live ? ' is-live' : ''}`}
      onPress={() => openSource(source.id)}
      onFocus={() => hdmi.setFocus(source.id)}
      onBlur={() => hdmi.setFocus(null)}
    >
      <div class="source__video" ref={video} />
      <div class="source__strip">
        <div>
          <b class="source__name">
            {source.type} {source.number}
          </b>
          <span class="source__state">{live ? 'En vivo' : 'Con señal'}</span>
        </div>
        {live && soundOn && <Icon name="sound" size={32} />}
      </div>
    </Card>
  );
}
