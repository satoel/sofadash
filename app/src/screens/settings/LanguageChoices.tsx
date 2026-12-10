import type { ComponentChildren } from 'preact';
import { useApp } from '../../app-context';
import { LANGUAGES } from '../../i18n';
import { useStore } from '../../services/store';
import { Choice } from './controls';

interface LanguageChoicesProps {
  onFocus?: (node: HTMLElement) => void;
  children?: ComponentChildren;
}

export function LanguageChoices({ onFocus }: LanguageChoicesProps) {
  const { settings } = useApp();
  const { language } = useStore(settings);
  return (
    <div class="names">
      {LANGUAGES.map(({ id, name }) => (
        <Choice
          key={id}
          id={`language:${id}`}
          title={name}
          on={language.id === id}
          onFocus={onFocus}
          onPress={() => settings.update('language', { id })}
        />
      ))}
    </div>
  );
}
