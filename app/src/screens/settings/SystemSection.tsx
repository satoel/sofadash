import { t } from '../../i18n';
import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { debugPanel } from '../../debug/panel';
import { useStore } from '../../services/store';
import { Action, Toggle } from './controls';
import { LanguageChoices } from './LanguageChoices';

export function SystemSection() {
  const { goTo } = useApp();
  const on = useStore(debugPanel);
  return (
    <>
      <h2 class="label">{t('Idioma')}</h2>
      <LanguageChoices />
      <h2 class="label settings__label">{t('Configuración inicial')}</h2>
      <Action
        id="setup"
        title={t('Volver a hacerla paso a paso')}
        onPress={() => goTo({ name: 'setup', step: 'language' })}
      />
      <h2 class="label settings__label">{t('Diagnóstico')}</h2>
      <Toggle
        id="debug"
        title={t('Panel de diagnóstico')}
        text={t('También con {keys} en cualquier pantalla', { keys: '↑ ↑ ↓ ↓ ← → ← →' })}
        on={on}
        onPress={() => debugPanel.set(!on)}
      />
      <p class="settings__note">
        {APP_NAME} {__VERSION__}
      </p>
    </>
  );
}
