import { useApp } from '../app-context';
import { useStore } from '../services/store';
import { conditionText, degrees } from './weather-text';

export function Weather() {
  const { weather, settings } = useApp();
  const reading = useStore(weather.store);
  const { unit, city } = useStore(settings).weather;
  if (!reading || !city) return null;
  const condition = conditionText(reading.code);
  return (
    <div class="weather">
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
        Máx {degrees(reading.maxCelsius, unit)} · Mín {degrees(reading.minCelsius, unit)}
      </p>
    </div>
  );
}
