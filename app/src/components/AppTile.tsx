import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import type { AppInfo } from '../platform';
import { Card } from './Card';
import { Icon } from './Icon';

interface AppTileProps {
  app: AppInfo;
  onFocus?: (node: HTMLElement) => void;
}

export function AppTile({ app, onFocus }: AppTileProps) {
  const { openApp } = useApp();
  const [iconFailed, setIconFailed] = useState(false);
  return (
    <Card id={`app:${app.id}`} className="tile" onPress={() => openApp(app.id)} onFocus={onFocus}>
      {app.iconPath && !iconFailed ? (
        <img class="tile__icon" src={app.iconPath} onError={() => setIconFailed(true)} />
      ) : (
        <Icon name="app" size={48} />
      )}
      <b class="tile__name">{app.name}</b>
    </Card>
  );
}
