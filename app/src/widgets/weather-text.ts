import type { Settings } from '../services/settings';

/** Rounded degrees in the chosen unit, e.g. "24°". */
export function degrees(celsius: number, unit: Settings['weather']['unit']): string {
  const value = Math.round(unit === 'fahrenheit' ? (celsius * 9) / 5 + 32 : celsius);
  return `${value === 0 ? 0 : value}°`; // Math.round can return -0.
}

/** WMO weather codes, as used by Open-Meteo. */
export function conditionText(code: number): string {
  if (code === 0) return 'Despejado';
  if (code === 1) return 'Mayormente despejado';
  if (code === 2) return 'Algo nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Niebla';
  if (code === 56 || code === 57) return 'Llovizna helada';
  if (code === 66 || code === 67) return 'Lluvia helada';
  if (code >= 51 && code <= 55) return 'Llovizna';
  if (code >= 61 && code <= 65) return 'Lluvia';
  if (code >= 71 && code <= 77) return 'Nieve';
  if (code >= 80 && code <= 82) return 'Chaparrones';
  if (code === 85 || code === 86) return 'Nevadas';
  if (code === 96 || code === 99) return 'Tormenta con granizo';
  if (code >= 95 && code <= 99) return 'Tormenta';
  return '';
}
