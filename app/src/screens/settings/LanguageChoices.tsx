import { useApp } from '../../app-context';
import { LANGUAGES } from '../../i18n';
import { useStore } from '../../services/store';
import { Choice } from './controls';

export function LanguageChoices() {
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
          onPress={() => settings.update('language', { id })}
        />
      ))}
    </div>
  );
}
