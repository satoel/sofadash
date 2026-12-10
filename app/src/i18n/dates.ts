import { currentLanguage, type Language } from '.';

const list = (text: string) => text.split(' ');

// Spelled out instead of using Intl: the TV may not carry every locale.
const DAYS: Record<Language, string[]> = {
  es: list('Domingo Lunes Martes Miércoles Jueves Viernes Sábado'),
  en: list('Sunday Monday Tuesday Wednesday Thursday Friday Saturday'),
  de: list('Sonntag Montag Dienstag Mittwoch Donnerstag Freitag Samstag'),
  ru: list('Воскресенье Понедельник Вторник Среда Четверг Пятница Суббота'),
  ja: list('日 月 火 水 木 金 土'),
  zh: list('日 一 二 三 四 五 六'),
};

const MONTHS = {
  es: list(
    'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
  ),
  en: list('January February March April May June July August September October November December'),
  de: list('Januar Februar März April Mai Juni Juli August September Oktober November Dezember'),
  ru: list('января февраля марта апреля мая июня июля августа сентября октября ноября декабря'),
};

export function dateText(date: Date): string {
  const language = currentLanguage();
  const weekday = DAYS[language][date.getDay()]!;
  const day = date.getDate();
  const month = date.getMonth();
  switch (language) {
    case 'es':
      return `${weekday} ${day} de ${MONTHS.es[month]}`;
    case 'en':
      return `${weekday}, ${MONTHS.en[month]} ${day}`;
    case 'de':
      return `${weekday}, ${day}. ${MONTHS.de[month]}`;
    case 'ru':
      return `${weekday}, ${day} ${MONTHS.ru[month]}`;
    case 'ja':
      return `${month + 1}月${day}日(${weekday})`;
    case 'zh':
      return `${month + 1}月${day}日 星期${weekday}`;
  }
}
