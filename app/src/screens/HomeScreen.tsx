import { useMemo } from 'preact/hooks';
import { useApp } from '../app-context';
import { Screen } from '../navigation/Screen';
import { Layout } from '../themes/Layout';
import type { Theme } from '../themes';
import { createWidgets } from '../widgets';

export function HomeScreen({ theme }: { theme: Theme }) {
  const { house } = useApp();
  const widgets = useMemo(() => createWidgets(house), [house]);
  return (
    <Screen name="home">
      <Layout node={theme.layouts.home} catalog={widgets} fill />
    </Screen>
  );
}
