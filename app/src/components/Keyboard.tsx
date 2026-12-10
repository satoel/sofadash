import { Card } from './Card';

const LETTERS = 'abcdefghijklmnñopqrstuvwxyz';

/** On-screen keyboard: the TV's own has not been verified (docs/platform-notes.md). */
export function Keyboard({
  digits,
  onType,
  onDelete,
}: {
  digits?: boolean;
  onType: (text: string) => void;
  onDelete: () => void;
}) {
  return (
    <div class="keyboard">
      {(LETTERS + (digits ? '0123456789' : '')).split('').map((letter) => (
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
        Espacio
      </Card>
      <Card id="key:delete" className="keyboard__key keyboard__key--wide" onPress={onDelete}>
        Borrar
      </Card>
    </div>
  );
}
