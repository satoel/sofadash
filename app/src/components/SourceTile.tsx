import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { useApp } from '../app-context';
import type { VideoSource } from '../platform';
import { sourceName } from '../services/source-names';
import { useStore } from '../services/store';
import { Card } from './Card';
import { Icon } from './Icon';

/**
 * An input: as big as its picture while it is the live one, otherwise the size of an app.
 * The TV paints the video over the page, so nothing may be drawn on top of it.
 */
export function SourceTile({ source }: { source: VideoSource }) {
  const { hdmi, settings, openSource, goTo } = useApp();
  const { liveId, fresh, soundOn } = useStore(hdmi.store);
  const { names } = useStore(settings).hdmi;
  const video = useRef<HTMLDivElement>(null);
  const lastRect = useRef('');
  const isLive = liveId === source.id;
  const isPlaying = isLive && fresh;
  const name = sourceName(source, names);

  // On every render: whatever moved this card also rendered the row it lives in.
  useLayoutEffect(() => {
    if (!isPlaying || !video.current) return;
    const { left, top, width, height } = video.current.getBoundingClientRect();
    const key = [left, top, width, height].join();
    if (key === lastRect.current) return;
    lastRect.current = key;
    hdmi.attach(source.id, { left, top, width, height });
  });

  useLayoutEffect(() => {
    if (!isPlaying) return;
    return () => {
      lastRect.current = '';
      hdmi.detach(source.id);
    };
  }, [isPlaying, source.id]);

  useEffect(() => () => hdmi.setFocus(null), []);

  return (
    <Card
      id={`source:${source.id}`}
      className={isLive ? 'source' : 'tile'}
      onPress={() => openSource(source.id)}
      onHold={() => goTo({ name: 'source-menu', sourceId: source.id, from: 'home' })}
      onFocus={() => hdmi.setFocus(source.id)}
      onBlur={() => hdmi.setFocus(null)}
    >
      {isLive ? (
        <>
          <div class="source__video" ref={video} />
          <div class="source__strip">
            <div class="source__text">
              <b class="source__name">{name}</b>
              <span class="source__state">En vivo</span>
            </div>
            {soundOn && <Icon name="sound" size={32} />}
          </div>
        </>
      ) : (
        <>
          <Icon name="input" size={48} />
          <div>
            <b class="tile__name">{name}</b>
            <span class="tile__state">{source.hasSignal ? 'Con señal' : 'Sin señal'}</span>
          </div>
        </>
      )}
    </Card>
  );
}
