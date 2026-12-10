import { useApp } from '../app-context';
import type { AppInfo } from '../platform';
import type { AppMenuOrigin } from '../routes';
import { AppIcon } from './AppIcon';
import { Card } from './Card';

interface AppTileProps {
  app: AppInfo;
  /** Where its menu goes back to. */
  from: AppMenuOrigin;
  dimmed?: boolean;
  onFocus?: (node: HTMLElement) => void;
}

export function AppTile({ app, from, dimmed, onFocus }: AppTileProps) {
  const { openApp, goTo } = useApp();
  return (
    <Card
      id={`app:${app.id}`}
      className={`tile${dimmed ? ' is-dimmed' : ''}`}
      onPress={() => openApp(app.id)}
      onHold={() => goTo({ name: 'app-menu', appId: app.id, from })}
      onFocus={onFocus}
    >
      <AppIcon app={app} />
      <b class="tile__name">{app.name}</b>
    </Card>
  );
}
