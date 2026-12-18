import { t } from '../i18n';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { pinnedApps } from '../services/dock';
import { useStore } from '../services/store';

const DEFAULT_SOURCES = ['hdmi', 'jellyfin', 'moonlight', 'pinned', 'allApps'];

/** What the launcher widgets show, out of the `sources` their theme asks for. */
export function useLauncher(props: Record<string, unknown>) {
  const { apps, hdmi, settings, jellyfin, moonlight } = useApp();
  const appList = useStore(apps.store);
  const { sources, seen } = useStore(hdmi.store);
  const { dock, hdmi: hdmiSettings } = useStore(settings);
  const isJellyfinOn = useStore(jellyfin.store).status !== 'off';
  const isMoonlightOn = useStore(moonlight.store).status !== 'off';
  const wanted = Array.isArray(props.sources) ? props.sources : DEFAULT_SOURCES;
  const has = (name: string) => wanted.indexOf(name) >= 0;
  return {
    inputs: has('hdmi')
      ? sources.filter(({ id }) => seen.indexOf(id) >= 0 && hdmiSettings.hidden.indexOf(id) < 0)
      : [],
    pinned: has('pinned') ? pinnedApps(appList, dock) : [],
    hasJellyfin: has('jellyfin') && isJellyfinOn,
    hasMoonlight: has('moonlight') && isMoonlightOn,
    hasAllApps: has('allApps'),
  };
}

export function AllAppsTile({ onFocus }: { onFocus: (node: HTMLElement) => void }) {
  const { goTo } = useApp();
  return (
    <Card id="all-apps" className="tile" onPress={() => goTo({ name: 'apps' })} onFocus={onFocus}>
      <Icon name="apps" size={48} />
      <b class="tile__name">{t('Todas las apps')}</b>
    </Card>
  );
}

/** Opens the screen of something that is not an app: Jellyfin's rows, or the PC's games. */
export function MediaTiles({
  hasJellyfin,
  hasMoonlight,
  onFocus,
}: {
  hasJellyfin: boolean;
  hasMoonlight: boolean;
  onFocus: (node: HTMLElement) => void;
}) {
  const { goTo } = useApp();
  return (
    <>
      {hasJellyfin && (
        <Card
          id="jellyfin"
          className="tile tile--media"
          onPress={() => goTo({ name: 'jellyfin' })}
          onFocus={onFocus}
        >
          <Icon name="film" size={48} />
          <b class="tile__name">Jellyfin</b>
        </Card>
      )}
      {hasMoonlight && (
        <Card
          id="games"
          className="tile tile--media"
          onPress={() => goTo({ name: 'games' })}
          onFocus={onFocus}
        >
          <Icon name="gamepad" size={48} />
          <b class="tile__name">{t('Juegos de la PC')}</b>
        </Card>
      )}
    </>
  );
}
