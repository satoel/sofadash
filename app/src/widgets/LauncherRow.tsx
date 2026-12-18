import { tName } from '../i18n';
import { AppTile } from '../components/AppTile';
import { SourceTile } from '../components/SourceTile';
import { useReveal } from '../navigation/useReveal';
import type { WidgetProps } from '../layouts/Layout';
import { AllAppsTile, MediaTiles, useLauncher } from './launcher';

export function LauncherRow({ props }: WidgetProps) {
  const { inputs, pinned, hasAllApps, hasJellyfin, hasMoonlight } = useLauncher(props);
  const { viewport, reveal, style } = useReveal('x', 16);
  const hasApps = pinned.length > 0 || hasAllApps || hasJellyfin || hasMoonlight;
  const isEmpty = !inputs.length && !hasApps;
  return (
    <section>
      {typeof props.title === 'string' && !isEmpty && <h2 class="label">{tName(props.title)}</h2>}
      <div class="launcher">
        {inputs.length > 0 && (
          <div class="launcher__inputs">
            {inputs.map((source) => (
              <SourceTile key={source.id} source={source} />
            ))}
          </div>
        )}
        {hasApps && (
          <div class="launcher__apps" ref={viewport}>
            <div class="launcher__strip" style={style}>
              <MediaTiles hasJellyfin={hasJellyfin} hasMoonlight={hasMoonlight} onFocus={reveal} />
              {pinned.map((app) => (
                <AppTile key={app.id} app={app} from="home" onFocus={reveal} />
              ))}
              {hasAllApps && <AllAppsTile onFocus={reveal} />}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
