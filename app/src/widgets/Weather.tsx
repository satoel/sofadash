import { t } from '../i18n';
import { useApp } from '../app-context';
import { WeatherIcon } from '../components/WeatherIcon';
import { useStore } from '../services/store';
import { weatherKind } from './weather-kind';
import { conditionText, degrees } from './weather-text';

export function Weather() {
  const { weather, settings } = useApp();
  const reading = useStore(weather.store);
  const { unit, city } = useStore(settings).weather;
  if (!reading || !city) return null;
  const kind = weatherKind(reading.code);
  const condition = conditionText(reading.code);
  return (
    <div class="weather">
      {kind && <WeatherIcon kind={kind} isDay={reading.isDay !== false} />}
      <div>
        <div class="weather__now">
          <span class="weather__temperature">
            {degrees(reading.celsius, unit)}
            {unit === 'fahrenheit' ? 'F' : 'C'}
          </span>
          <span class="weather__summary">
            {condition && `${condition} · `}
            {city.name}
          </span>
        </div>
        <p class="weather__range">
          {t('Máx {max} · Mín {min}', {
            max: degrees(reading.maxCelsius, unit),
            min: degrees(reading.minCelsius, unit),
          })}
        </p>
      </div>
    </div>
  );
}
