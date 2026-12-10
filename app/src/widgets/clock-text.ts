const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const twoDigits = (n: number) => (n < 10 ? `0${n}` : String(n));

/** Spelled out instead of using Intl: the TV may not carry the Spanish locale. */
export function clockText(now: Date, format: '24h' | '12h') {
  const hour = now.getHours();
  const greeting =
    hour < 6 || hour >= 20 ? 'Buenas noches' : hour < 13 ? 'Buen día' : 'Buenas tardes';
  return {
    greeting,
    time: `${format === '24h' ? twoDigits(hour) : hour % 12 || 12}:${twoDigits(now.getMinutes())}`,
    period: format === '24h' ? '' : hour < 12 ? 'AM' : 'PM',
    date: `${DAYS[now.getDay()]} ${now.getDate()} de ${MONTHS[now.getMonth()]}`,
  };
}
