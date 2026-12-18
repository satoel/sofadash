import { useApp } from '../app-context';
import { AppTile } from '../components/AppTile';
import { SourceTile } from '../components/SourceTile';
import { useReveal } from '../navigation/useReveal';
import { useStore } from '../services/store';
import type { WidgetProps } from '../layouts/Layout';
import { AllAppsTile, MediaTiles, useLauncher } from './launcher';

const DEFAULT_ROWS = 3;
const DEFAULT_LIVE_WIDTH = 416;
const ROW_HEIGHT = 196;
const GAP = 24;

/** The inputs on the left, where they never move, and next to them the apps, which scroll. */
export function LauncherGrid({ props }: WidgetProps) {
  const { hdmi } = useApp();
  const { liveId } = useStore(hdmi.store);
  const { inputs, pinned, hasAllApps, hasJellyfin, hasMoonlight } = useLauncher(props);
  const { viewport, reveal, style } = useReveal('y', GAP);
  const rows = typeof props.rows === 'number' ? props.rows : DEFAULT_ROWS;
  const liveWidth = typeof props.liveWidth === 'number' ? props.liveWidth : DEFAULT_LIVE_WIDTH;
  const liveSize = {
    '--live-width': `${liveWidth}px`,
    '--live-height': `${(liveWidth * 9) / 16}px`,
  };
  const isLive = inputs.some(({ id }) => id === liveId);
  // Whole rows, plus room above and below for the focused card's scale.
  const height = rows * ROW_HEIGHT + (rows + 1) * GAP;

  return (
    <section class="launcher launcher-grid" style={liveSize}>
      {inputs.length > 0 && (
        <div class={`launcher-grid__inputs${isLive ? ' is-live' : ''}`}>
          {inputs.map((source) => (
            <SourceTile key={source.id} source={source} />
          ))}
        </div>
      )}
      <div class="launcher-grid__apps" ref={viewport} style={{ height: `${height}px` }}>
        <div class="launcher-grid__cards" style={style}>
          <MediaTiles hasJellyfin={hasJellyfin} hasMoonlight={hasMoonlight} onFocus={reveal} />
          {pinned.map((app) => (
            <AppTile key={app.id} app={app} from="home" onFocus={reveal} />
          ))}
          {hasAllApps && <AllAppsTile onFocus={reveal} />}
        </div>
      </div>
    </section>
  );
}
