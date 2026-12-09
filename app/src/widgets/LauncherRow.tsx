import { useApp } from '../app-context';
import { AppTile } from '../components/AppTile';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { SourceTile } from '../components/SourceTile';
import { pickPinned } from '../services/apps';
import { useStore } from '../services/store';
import type { WidgetProps } from '../themes/Layout';

// Widths in styles.css, gap included. The row does not scroll: it shows what fits.
const ROW_WIDTH = 1728 + 24;
const SOURCE_WIDTH = 436 + 24;
const TILE_WIDTH = 264 + 24;

export function LauncherRow({ props }: WidgetProps) {
  const { apps, hdmi, goTo } = useApp();
  const appList = useStore(apps.store);
  const { sources } = useStore(hdmi.store);
  const wanted = Array.isArray(props.sources) ? props.sources : ['hdmi', 'pinned', 'allApps'];
  const has = (name: string) => wanted.indexOf(name) >= 0;

  let free = ROW_WIDTH - (has('allApps') ? TILE_WIDTH : 0);
  const inputs = has('hdmi')
    ? sources.filter((s) => s.hasSignal).slice(0, Math.floor(free / SOURCE_WIDTH))
    : [];
  free -= inputs.length * SOURCE_WIDTH;
  const pinned = has('pinned') ? pickPinned(appList, Math.floor(free / TILE_WIDTH)) : [];

  return (
    <section>
      {typeof props.title === 'string' && <h2 class="label">{props.title}</h2>}
      <div class="row row--bottom">
        {inputs.map((source) => (
          <SourceTile key={source.id} source={source} />
        ))}
        {pinned.map((app) => (
          <AppTile key={app.id} app={app} />
        ))}
        {has('allApps') && (
          <Card id="all-apps" className="tile" onPress={() => goTo({ name: 'apps' })}>
            <Icon name="apps" size={48} />
            <b class="tile__name">Todas las apps</b>
          </Card>
        )}
      </div>
    </section>
  );
}
