import { useMemo } from 'preact/hooks';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { resetLooks } from '../services/settings';
import { findTheme } from '../themes';
import { findLayout } from '../layouts';
import { Layout } from '../layouts/Layout';
import { installedThemes } from '../themes/installed';
import { ThemeBoundary } from '../themes/ThemeBoundary';
import { createWidgets } from '../widgets';

export function HomeScreen() {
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
  const layout = findLayout(looks.layout.id);
  return (
    <ThemeBoundary key={`${id} ${layout.id}`} onError={() => resetLooks(settings)}>
      <Screen name="home">
        {/* What a theme's CSS is scoped to. */}
        <div class="themed" data-theme={id}>
          <Layout node={layout.home} catalog={widgets} fill />
        </div>
      </Screen>
    </ThemeBoundary>
  );
}
