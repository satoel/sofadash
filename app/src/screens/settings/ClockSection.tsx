import { t } from '../../i18n';
import { useApp } from '../../app-context';
import { Card } from '../../components/Card';
import { useStore } from '../../services/store';
import { Choice, Toggle } from './controls';

export function ClockSection() {
  const { settings, goTo } = useApp();
  const { weather } = useStore(settings);
  const { city } = weather;
  return (
    <>
      <h2 class="label">{t('Reloj')}</h2>
      <ClockChoices />
      <h2 class="label settings__label">{t('Clima')}</h2>
      <Toggle
        id="weather"
        title={t('Clima en el Inicio')}
        text={t('Temperatura y estado del tiempo de tu ciudad')}
        on={weather.enabled}
        onPress={() => settings.update('weather', { enabled: !weather.enabled })}
      />
      <Card id="city" className="toggle" onPress={() => goTo({ name: 'city' })}>
        <div>
          <b class="toggle__title">{t('Ciudad')}</b>
          <span class="toggle__text">{city ? city.region : t('OK para elegirla')}</span>
        </div>
        <span class="toggle__value">{city ? city.name : t('Sin elegir')}</span>
      </Card>
      <div class="settings__row">
        <UnitChoices />
      </div>
      <p class="settings__note">
        {t('Datos del clima: {source}', { source: 'Open-Meteo.com (CC BY 4.0)' })}
      </p>
    </>
  );
}

export function ClockChoices() {
  const { settings } = useApp();
  const { clock } = useStore(settings);
  return (
    <div class="row">
      <Choice
        id="clock:24h"
        title={t('24 horas')}
        text="22:41"
        on={clock.format === '24h'}
        onPress={() => settings.update('clock', { format: '24h' })}
      />
      <Choice
        id="clock:12h"
        title={t('12 horas')}
        text="10:41 PM"
        on={clock.format === '12h'}
        onPress={() => settings.update('clock', { format: '12h' })}
      />
    </div>
  );
}

export function UnitChoices() {
  const { settings } = useApp();
  const { weather } = useStore(settings);
  return (
    <div class="row">
      <Choice
        id="unit:celsius"
        title="Celsius"
        text="24°C"
        on={weather.unit === 'celsius'}
        onPress={() => settings.update('weather', { unit: 'celsius' })}
      />
      <Choice
        id="unit:fahrenheit"
        title="Fahrenheit"
        text="75°F"
        on={weather.unit === 'fahrenheit'}
        onPress={() => settings.update('weather', { unit: 'fahrenheit' })}
      />
    </div>
  );
}
