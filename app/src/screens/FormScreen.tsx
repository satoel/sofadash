import { useState } from 'preact/hooks';
import { FullKeyboard } from '../components/FullKeyboard';
import { t, type Text } from '../i18n';
import { Screen } from '../navigation/Screen';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

export interface FormField {
  id: string;
  title: Text;
  placeholder?: string;
  /** Shown as dots, but for the last character. */
  isSecret?: boolean;
  initial?: string;
  /** Under the keyboard while it is being typed. */
  hint?: Text;
}

interface FormScreenProps {
  name: string;
  path: string;
  fields: FormField[];
  /** A problem with what was typed, to stay on that field. */
  check?(id: string, value: string): string | null;
  /** Resolves to a problem to show, or to null once it is done. */
  onSubmit(values: Record<string, string>): Promise<string | null>;
}

/** The last character only, so that one can check what was just typed. */
function masked(text: string): string {
  return text.slice(0, -1).replace(/./g, '•') + text.slice(-1);
}

/** Several things typed with the remote, one after the other. */
export function FormScreen({ name, path, fields, check, onSubmit }: FormScreenProps) {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState(() => {
    const initial: Record<string, string> = {};
    fields.forEach(({ id, initial: value }) => (initial[id] = value || ''));
    return initial;
  });
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const field = fields[index]!;
  const value = values[field.id] || '';
  const isLast = index === fields.length - 1;

  const change = (text: string) => {
    setProblem('');
    setValues((old) => ({ ...old, [field.id]: text }));
  };

  async function next(): Promise<void> {
    if (isBusy) return;
    const wrong = check ? check(field.id, value) : null;
    if (wrong) return setProblem(wrong);
    if (!isLast) return setIndex(index + 1);
    setIsBusy(true);
    setProblem('');
    const reached = await onSubmit(values);
    setIsBusy(false);
    if (reached) setProblem(reached);
  }

  return (
    <Screen name={name} startsOver>
      <ScreenHeader path={path} title={t(field.title)} />
      <div class="typing">
        <div class="typing__keyboard">
          <div class="typing__text">
            <span class="typing__line">
              {field.isSecret ? masked(value) : value}
              {!value && field.placeholder && (
                <span class="typing__placeholder">{field.placeholder}</span>
              )}
            </span>
          </div>
          <FullKeyboard
            onType={(text) => change(value + text)}
            onDelete={() => change(value.slice(0, -1))}
          />
        </div>
        <div class="typing__side">
          <Action
            id="next"
            title={isBusy ? t('Conectando…') : t(isLast ? 'Entrar' : 'Siguiente')}
            onPress={() => void next()}
          />
          {index > 0 && (
            <Action
              id="previous"
              title={t('Atrás')}
              onPress={() => {
                setProblem('');
                setIndex(index - 1);
              }}
            />
          )}
          {field.hint && <p class="typing__hint">{t(field.hint)}</p>}
          {problem && <p class="typing__hint sign-in__problem">{problem}</p>}
        </div>
      </div>
    </Screen>
  );
}
