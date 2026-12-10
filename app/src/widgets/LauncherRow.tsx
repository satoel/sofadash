import { useApp } from '../app-context';
import { AppTile } from '../components/AppTile';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { SourceTile } from '../components/SourceTile';
import { useReveal } from '../navigation/useReveal';
import { pinnedApps } from '../services/dock';
import { useStore } from '../services/store';
import type { WidgetProps } from '../themes/Layout';

const DEFAULT_SOURCES = ['hdmi', 'pinned', 'allApps'];

export function LauncherRow({ props }: WidgetProps) {
  const { apps, hdmi, settings, goTo } = useApp();
  const appList = useStore(apps.store);
  const { sources, seen } = useStore(hdmi.store);
  const { dock, hdmi: hdmiSettings } = useStore(settings);
  // Only the apps scroll: the live picture must stay where it is.
  const { viewport, reveal, style } = useReveal('x');
  const wanted = Array.isArray(props.sources) ? props.sources : DEFAULT_SOURCES;
  const has = (name: string) => wanted.indexOf(name) >= 0;

  const inputs = has('hdmi')
    ? sources.filter(({ id }) => seen.indexOf(id) >= 0 && hdmiSettings.hidden.indexOf(id) < 0)
    : [];
  const pinned = has('pinned') ? pinnedApps(appList, dock) : [];

  return (
    <section>
      {typeof props.title === 'string' && <h2 class="label">{props.title}</h2>}
      <div class="launcher">
        {inputs.map((source) => (
          <SourceTile key={source.id} source={source} />
        ))}
        <div class="launcher__apps" ref={viewport}>
          <div class="launcher__strip" style={style}>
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
