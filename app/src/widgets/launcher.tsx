import { t } from '../i18n';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { pinnedApps } from '../services/dock';
import { useStore } from '../services/store';

const DEFAULT_SOURCES = ['hdmi', 'pinned', 'allApps'];

/** What the launcher widgets show, out of the `sources` their theme asks for. */
export function useLauncher(props: Record<string, unknown>) {
  const { apps, hdmi, settings } = useApp();
  const appList = useStore(apps.store);
  const { sources, seen } = useStore(hdmi.store);
  const { dock, hdmi: hdmiSettings } = useStore(settings);
  const wanted = Array.isArray(props.sources) ? props.sources : DEFAULT_SOURCES;
  const has = (name: string) => wanted.indexOf(name) >= 0;
  return {
    inputs: has('hdmi')
      ? sources.filter(({ id }) => seen.indexOf(id) >= 0 && hdmiSettings.hidden.indexOf(id) < 0)
      : [],
    pinned: has('pinned') ? pinnedApps(appList, dock) : [],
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
