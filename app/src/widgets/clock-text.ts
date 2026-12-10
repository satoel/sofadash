import { t } from '../i18n';
import { dateText } from '../i18n/dates';
const twoDigits = (n: number) => (n < 10 ? `0${n}` : String(n));

export function clockText(now: Date, format: '24h' | '12h') {
  const hour = now.getHours();
  const greeting =
    hour < 6 || hour >= 20 ? t('Buenas noches') : hour < 13 ? t('Buen día') : t('Buenas tardes');
  return {
    greeting,
    time: `${format === '24h' ? twoDigits(hour) : hour % 12 || 12}:${twoDigits(now.getMinutes())}`,
    period: format === '24h' ? '' : hour < 12 ? 'AM' : 'PM',
    date: dateText(now),
  };
}
