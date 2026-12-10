import { useApp } from '../app-context';
import { LiveVideo } from '../components/LiveVideo';
import { useStore } from '../services/store';

export function ScreenHeader({ path, title }: { path: string; title: string }) {
  const { hdmi, settings } = useApp();
  const { liveId, fresh } = useStore(hdmi.store);
  const { floating } = useStore(settings).hdmi;
  return (
    <header class="screen-header">
      <p class="screen-header__path">{path}</p>
      <h1 class="screen-header__title">{title}</h1>
      {floating && liveId && fresh && (
        <LiveVideo key={liveId} sourceId={liveId} className="mini-preview" />
      )}
    </header>
  );
}
