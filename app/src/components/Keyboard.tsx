import { currentLanguage, t, type Language } from '../i18n';
import { Card } from './Card';

const LATIN = 'abcdefghijklmnopqrstuvwxyz';
const LETTERS: Record<Language, string> = {
  es: 'abcdefghijklmnñopqrstuvwxyz',
  en: LATIN,
  de: `${LATIN}äöüß`,
  ru: 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
  ja: LATIN,
  zh: LATIN,
};

/** On-screen keyboard: the TV's own has not been verified (docs/platform-notes.md). */
export function Keyboard({
  digits,
  latin,
  onType,
  onDelete,
}: {
  digits?: boolean;
  /** For names that are usually Latin, like PS5, in any language. */
  latin?: boolean;
  onType: (text: string) => void;
  onDelete: () => void;
}) {
  const language = currentLanguage();
  return (
    <div class="keyboard">
      {((latin && language === 'ru' ? LATIN : LETTERS[language]) + (digits ? '0123456789' : ''))
        .split('')
        .map((letter) => (
          <Card
            key={letter}
            id={`key:${letter}`}
            className="keyboard__key"
            onPress={() => onType(letter)}
          >
            {letter}
          </Card>
        ))}
      <Card
        id="key:space"
        className="keyboard__key keyboard__key--wide"
        onPress={() => onType(' ')}
      >
        {t('Espacio')}
      </Card>
      <Card id="key:delete" className="keyboard__key keyboard__key--wide" onPress={onDelete}>
        {t('Borrar')}
      </Card>
    </div>
  );
}
