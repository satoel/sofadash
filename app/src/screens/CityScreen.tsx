import { t, trail } from '../i18n';
import { useApp } from '../app-context';
import { CityPicker } from '../components/CityPicker';
import { Screen } from '../navigation/Screen';
import { ScreenHeader } from './ScreenHeader';

export function CityScreen() {
  const { settings, goTo } = useApp();
  return (
    <Screen name="city" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Reloj y clima')}
        title={t('Elegí tu ciudad')}
      />
      <CityPicker
        onPick={(city) => {
          settings.update('weather', { city, enabled: true });
          goTo({ name: 'settings', section: 'clock' });
        }}
      />
    </Screen>
  );
}
