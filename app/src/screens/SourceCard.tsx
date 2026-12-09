import { useLayoutEffect, useRef } from 'preact/hooks';
import { Card } from '../components/Card';
import { usePlatform } from '../platform/context';
import type { VideoSource } from '../platform';

interface SourceCardProps {
  source: VideoSource;
  live: boolean;
  onToggle: () => void;
}

export function SourceCard({ source, live, onToggle }: SourceCardProps) {
  const platform = usePlatform();
  const screen = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!live || !screen.current) return;
    // Measured after render: a live card drops the focus scale, so the rect is the real one.
    platform.video
      .showPreview(source, screen.current.getBoundingClientRect())
      .catch((error) => console.error('Preview failed', error));
    return () => {
      platform.video.hide().catch((error) => console.error('Hide failed', error));
    };
  }, [live, source.id]);

  return (
    <Card focusKey={`source-${source.id}`} className={live ? 'is-live' : ''} onPress={onToggle}>
      <div class="card__screen" ref={screen} />
      <div class="card__title">
        {source.type} {source.number}
      </div>
      <div class="card__caption">{source.hasSignal ? 'Con señal' : 'Sin señal'}</div>
    </Card>
  );
}
