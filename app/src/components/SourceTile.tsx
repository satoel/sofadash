import { t } from '../i18n';
import { useEffect } from 'preact/hooks';
import { useApp } from '../app-context';
import type { VideoSource } from '../platform';
import { sourceName } from '../services/source-names';
import { useStore } from '../services/store';
import { Card } from './Card';
import { Icon } from './Icon';
import { LiveVideo } from './LiveVideo';

/**
 * An input: as big as its picture while it is the live one, otherwise the size of an app.
 */
export function SourceTile({ source }: { source: VideoSource }) {
  const { hdmi, settings, openSource, goTo } = useApp();
  const { liveId, fresh, soundOn } = useStore(hdmi.store);
  const { names } = useStore(settings).hdmi;
  const isLive = liveId === source.id;
  const name = sourceName(source, names);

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
          {fresh ? (
            <LiveVideo key={source.id} sourceId={source.id} className="source__video" />
          ) : (
            <div class="source__video" />
          )}
          <div class="source__strip">
            <div class="source__text">
              <b class="source__name">{name}</b>
              <span class="source__state">{t('En vivo')}</span>
            </div>
            {soundOn && <Icon name="sound" size={32} />}
          </div>
        </>
      ) : (
        <>
          <Icon name="input" size={48} />
          <div>
            <b class="tile__name">{name}</b>
            <span class="tile__state">{source.hasSignal ? t('Con señal') : t('Sin señal')}</span>
          </div>
        </>
      )}
    </Card>
  );
}
