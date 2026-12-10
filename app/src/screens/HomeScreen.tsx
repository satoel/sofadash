import { useMemo } from 'preact/hooks';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import { useStore } from '../services/store';
import { Layout } from '../themes/Layout';
import type { Theme } from '../themes';
import { createWidgets } from '../widgets';

export function HomeScreen({ theme }: { theme: Theme }) {
  const { house, weather } = useApp();
  const hasWeather = useStore(weather.store) !== null;
  const widgets = useMemo(() => createWidgets(house, hasWeather), [house, hasWeather]);
  return (
    <Screen name="home">
      <Layout node={theme.layouts.home} catalog={widgets} fill />
    </Screen>
  );
}
