import { useApp } from '../../app-context';
import { Card } from '../../components/Card';
import { useStore } from '../../services/store';
import { Choice, Toggle } from './controls';

export function ClockSection() {
  const { settings, goTo } = useApp();
  const { clock, weather } = useStore(settings);
  const { city } = weather;
  return (
    <>
      <h2 class="label">Reloj</h2>
      <div class="row">
        <Choice
          id="clock:24h"
          title="24 horas"
          text="22:41"
          on={clock.format === '24h'}
          onPress={() => settings.update('clock', { format: '24h' })}
        />
        <Choice
          id="clock:12h"
          title="12 horas"
          text="10:41 PM"
          on={clock.format === '12h'}
          onPress={() => settings.update('clock', { format: '12h' })}
        />
      </div>
      <h2 class="label settings__label">Clima</h2>
      <Toggle
        id="weather"
        title="Clima en el Inicio"
        text="Temperatura y estado del tiempo de tu ciudad"
        on={weather.enabled}
        onPress={() => settings.update('weather', { enabled: !weather.enabled })}
      />
      <Card id="city" className="toggle" onPress={() => goTo({ name: 'city' })}>
        <div>
          <b class="toggle__title">Ciudad</b>
          <span class="toggle__text">{city ? city.region : 'OK para elegirla'}</span>
        </div>
        <span class="toggle__value">{city ? city.name : 'Sin elegir'}</span>
      </Card>
      <div class="row settings__row">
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
      <p class="settings__note">Datos del clima: Open-Meteo.com (CC BY 4.0)</p>
    </>
  );
}
