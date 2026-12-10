import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import type { AppInfo } from '../platform';
import type { AppMenuOrigin } from '../routes';
import { Card } from './Card';
import { Icon } from './Icon';

interface AppTileProps {
  app: AppInfo;
  /** Where its menu goes back to. */
  from: AppMenuOrigin;
  dimmed?: boolean;
  onFocus?: (node: HTMLElement) => void;
}

export function AppTile({ app, from, dimmed, onFocus }: AppTileProps) {
  const { openApp, goTo } = useApp();
  const [iconFailed, setIconFailed] = useState(false);
  return (
    <Card
      id={`app:${app.id}`}
      className={`tile${dimmed ? ' is-dimmed' : ''}`}
      onPress={() => openApp(app.id)}
      onHold={() => goTo({ name: 'app-menu', appId: app.id, from })}
      onFocus={onFocus}
    >
      {app.iconPath && !iconFailed ? (
        <img class="tile__icon" src={app.iconPath} onError={() => setIconFailed(true)} />
      ) : (
        <Icon name="app" size={48} />
      )}
      <b class="tile__name">{app.name}</b>
    </Card>
  );
}
