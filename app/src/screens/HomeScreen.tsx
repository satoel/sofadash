import { useMemo, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { defaultTheme } from '../themes';
import { Layout } from '../themes/Layout';
import { ThemeBoundary } from '../themes/ThemeBoundary';
import { createWidgets } from '../widgets';

export function HomeScreen() {
  const { house, weather } = useApp();
  const hasWeather = useStore(weather.store) !== null;
  const widgets = useMemo(() => createWidgets(house, hasWeather), [house, hasWeather]);
  const [theme, setTheme] = useState(defaultTheme);
  return (
    <ThemeBoundary key={theme.manifest.id} onError={() => setTheme(defaultTheme)}>
      <Screen name="home">
        <Layout node={theme.layouts.home} catalog={widgets} fill />
      </Screen>
    </ThemeBoundary>
  );
}
