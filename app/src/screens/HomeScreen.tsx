import { useMemo } from 'preact/hooks';
import { useApp } from '../app-context';
import { moduleLayout, type OwnScreen } from '../navigation/pages';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { resetLooks } from '../services/settings';
import { findTheme } from '../themes';
import { findLayout, layoutById } from '../layouts';
import { Layout } from '../layouts/Layout';
import { installedThemes } from '../themes/installed';
import { ThemeBoundary } from '../themes/ThemeBoundary';
import { createWidgets } from '../widgets';

/** The home, or one of the user's own screens: a layout, or its modules (ADR-017). */
export function HomeScreen({ page }: { page?: OwnScreen }) {
  const { home, settings, weather } = useApp();
  const { house, status } = useStore(home.store);
  const hasHome = status !== 'off';
  const hasWeather = useStore(weather.store) !== null;
  const looks = useStore(settings);
  useStore(installedThemes());
  const choices = looks.homeAssistant;
  const widgets = useMemo(
    () => createWidgets({ house, choices, hasHome, hasWeather }),
    [house, choices, hasHome, hasWeather],
  );
  const { id } = findTheme(looks.theme.id).manifest;
  // Without the theme that brought its layout, back to its modules, or to the usual layout.
  const layout = page
    ? (page.layout && layoutById(page.layout)) ||
      (page.modules.length ? { id: '', home: moduleLayout(page) } : findLayout(''))
    : findLayout(looks.layout.id);
  return (
    <ThemeBoundary key={`${id} ${layout.id}`} onError={() => resetLooks(settings)}>
      <Screen name={page ? `page-${page.id}` : 'home'}>
        {/* What a theme's CSS is scoped to. */}
        <div class="themed" data-theme={id}>
          <Layout node={layout.home} catalog={widgets} fill />
        </div>
      </Screen>
    </ThemeBoundary>
  );
}
