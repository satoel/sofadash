import { useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { AppTile } from '../components/AppTile';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { Screen } from '../navigation/Screen';
import { visibleApps } from '../services/dock';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

export function AppsScreen() {
  const { apps, settings } = useApp();
  const list = useStore(apps.store);
  const { dock } = useStore(settings);
  const [showHidden, setShowHidden] = useState(false);
  const shown = showHidden ? list : visibleApps(list, dock);
  const hiddenCount = list.length - visibleApps(list, dock).length;
  const grid = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  // Scrolls with a transform, keeping the focused row clear of both edges.
  const reveal = (tile: HTMLElement) => {
    if (!grid.current || !viewport.current) return;
    const margin = 24;
    const top = tile.offsetTop - margin;
    const bottom = tile.offsetTop + tile.offsetHeight + margin;
    const height = viewport.current.offsetHeight;
    setOffset((old) => Math.max(0, Math.min(top, Math.max(old, bottom - height))));
  };

  return (
    <Screen name="apps">
      <ScreenHeader path="Inicio" title="Todas las apps" />
      <div class="apps" ref={viewport}>
        <div class="apps__grid" ref={grid} style={{ transform: `translateY(${-offset}px)` }}>
          {shown.map((app) => (
            <AppTile
              key={app.id}
              app={app}
              from="apps"
              dimmed={dock.hidden.indexOf(app.id) >= 0}
              onFocus={reveal}
            />
          ))}
          {hiddenCount > 0 && (
            <Card
              id="hidden"
              className="tile"
              onPress={() => setShowHidden((on) => !on)}
              onFocus={reveal}
            >
              <Icon name="apps" size={48} />
              <b class="tile__name">
                {showHidden ? 'No mostrar' : 'Mostrar'} ocultas ({hiddenCount})
              </b>
            </Card>
          )}
        </div>
        {!list.length && <p class="apps__empty">Buscando las apps de la tele…</p>}
      </div>
    </Screen>
  );
}
