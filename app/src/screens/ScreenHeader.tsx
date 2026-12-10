import { useApp } from '../app-context';
import { LiveVideo } from '../components/LiveVideo';
import { useStore } from '../services/store';

export function ScreenHeader({ path, title }: { path: string; title: string }) {
  const { liveId, fresh } = useStore(useApp().hdmi.store);
  return (
    <header class="screen-header">
      <p class="screen-header__path">{path}</p>
      <h1 class="screen-header__title">{title}</h1>
      {liveId && fresh && <LiveVideo key={liveId} sourceId={liveId} className="mini-preview" />}
    </header>
  );
}
