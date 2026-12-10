import { useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { AppTile } from '../components/AppTile';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { SourceTile } from '../components/SourceTile';
import { pinnedApps } from '../services/dock';
import { useStore } from '../services/store';
import type { WidgetProps } from '../themes/Layout';

/** Room for the focused card's scale and shadow, as in styles.css. */
const MARGIN = 24;

export function LauncherRow({ props }: WidgetProps) {
  const { apps, hdmi, settings, goTo } = useApp();
  const appList = useStore(apps.store);
  const { sources, seen } = useStore(hdmi.store);
  const { dock, hdmi: hdmiSettings } = useStore(settings);
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const wanted = Array.isArray(props.sources) ? props.sources : ['hdmi', 'pinned', 'allApps'];
  const has = (name: string) => wanted.indexOf(name) >= 0;

  const inputs = has('hdmi')
    ? sources.filter(({ id }) => seen.indexOf(id) >= 0 && hdmiSettings.hidden.indexOf(id) < 0)
    : [];
  const pinned = has('pinned') ? pinnedApps(appList, dock) : [];

  // Only the apps scroll: the live picture must stay where it is.
  const reveal = (tile: HTMLElement) => {
    if (!viewport.current) return;
    const left = tile.offsetLeft - MARGIN;
    const right = tile.offsetLeft + tile.offsetWidth + MARGIN;
    const width = viewport.current.offsetWidth;
    setOffset((old) => Math.max(0, Math.min(left, Math.max(old, right - width))));
  };

  return (
    <section>
      {typeof props.title === 'string' && <h2 class="label">{props.title}</h2>}
      <div class="launcher">
        {inputs.map((source) => (
          <SourceTile key={source.id} source={source} />
        ))}
        <div class="launcher__apps" ref={viewport}>
          <div class="launcher__strip" style={{ transform: `translateX(${-offset}px)` }}>
            {pinned.map((app) => (
              <AppTile key={app.id} app={app} from="home" onFocus={reveal} />
            ))}
            {has('allApps') && (
              <Card
                id="all-apps"
                className="tile"
                onPress={() => goTo({ name: 'apps' })}
                onFocus={reveal}
              >
                <Icon name="apps" size={48} />
                <b class="tile__name">Todas las apps</b>
              </Card>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
