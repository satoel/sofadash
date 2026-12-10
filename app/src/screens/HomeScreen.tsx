import { useMemo } from 'preact/hooks';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { defaultTheme, findTheme } from '../themes';
import { Layout } from '../themes/Layout';
import { ThemeBoundary } from '../themes/ThemeBoundary';
import { createWidgets } from '../widgets';

export function HomeScreen() {
  const { house, settings, weather } = useApp();
  const hasWeather = useStore(weather.store) !== null;
  const widgets = useMemo(() => createWidgets(house, hasWeather), [house, hasWeather]);
  const theme = findTheme(useStore(settings).theme.id);
  const { id } = theme.manifest;
  const goBackToDefault = () => settings.update('theme', { id: defaultTheme.manifest.id });
  return (
    <ThemeBoundary key={id} onError={goBackToDefault}>
      <Screen name="home">
        {/* What a theme's CSS is scoped to. */}
        <div class="themed" data-theme={id}>
          <Layout node={theme.layouts.home} catalog={widgets} fill />
        </div>
      </Screen>
    </ThemeBoundary>
  );
}
