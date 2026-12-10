import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { Card } from './Card';

const DIGITS = '1234567890';
const PAGES = {
  lower: `${DIGITS}qwertyuiopasdfghjkl-zxcvbnm.:/`,
  upper: `${DIGITS}QWERTYUIOPASDFGHJKL-ZXCVBNM.:/`,
  symbols: `${DIGITS}!@#$%^&*()-_=+[]{}|~;:'",.<>/?\\\``,
};

/** Every character of a keyboard, for addresses and passwords. */
export function FullKeyboard({
  onType,
  onDelete,
}: {
  onType: (text: string) => void;
  onDelete: () => void;
}) {
  const [page, setPage] = useState<keyof typeof PAGES>('lower');
  return (
    <div class="keyboard keyboard--full">
      {PAGES[page].split('').map((character, index) => (
        // By place, so that the focus stays where it is when the page changes.
        <Card
          key={index}
          id={`key:${index}`}
          className="keyboard__key"
          onPress={() => onType(character)}
        >
          {character}
        </Card>
      ))}
      <Card
        id="key:case"
        className="keyboard__key keyboard__key--case"
        onPress={() => setPage(page === 'upper' ? 'lower' : 'upper')}
      >
        {page === 'upper' ? 'abc' : 'ABC'}
      </Card>
      <Card
        id="key:symbols"
        className="keyboard__key keyboard__key--symbols"
        onPress={() => setPage(page === 'symbols' ? 'lower' : 'symbols')}
      >
        {page === 'symbols' ? 'abc' : '#+='}
      </Card>
      <Card
        id="key:space"
        className="keyboard__key keyboard__key--space"
        onPress={() => onType(' ')}
      >
        {t('Espacio')}
      </Card>
      <Card id="key:delete" className="keyboard__key keyboard__key--delete" onPress={onDelete}>
        {t('Borrar')}
      </Card>
    </div>
  );
}
