import { t } from '../../i18n';
import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { Logo } from '../../components/Logo';
import { ScrollArea } from '../../components/ScrollArea';
import { debugPanel } from '../../debug/panel';
import { testEvery } from '../../services/notifications/tests';
import { useStore } from '../../services/store';
import { Action, Toggle } from './controls';
import { LanguageChoices } from './LanguageChoices';
import { Pills } from './Pills';

/** Seconds. Zero for none. */
const TEST_EVERY = [0, 5, 10, 20, 60];

export function SystemSection() {
  const { goTo } = useApp();
  const on = useStore(debugPanel);
  const every = useStore(testEvery);
  return (
    <ScrollArea>
      {(reveal) => (
        <>
          <h2 class="label">{t('Idioma')}</h2>
          <LanguageChoices onFocus={reveal} />
          <h2 class="label settings__label">{t('Configuración')}</h2>
          <Action
            id="setup"
            title={t('Repetir la configuración inicial')}
            text={t('Paso a paso, sin borrar nada')}
            onFocus={reveal}
            onPress={() => goTo({ name: 'setup', step: 'language' })}
          />
          <Action
            id="reset"
            title={t('Restablecer de fábrica')}
            text={t('Borra toda la configuración y desvincula Home Assistant')}
            onFocus={reveal}
            onPress={() => goTo({ name: 'reset' })}
          />
          <h2 class="label settings__label">{t('Diagnóstico')}</h2>
          <Toggle
            id="debug"
            title={t('Panel de diagnóstico')}
            text={t('También con {keys} en cualquier pantalla', { keys: '↑ ↑ ↓ ↓ ← → ← →' })}
            on={on}
            onFocus={reveal}
            onPress={() => debugPanel.set(!on)}
          />
          {on && (
            <>
              <h2 class="label settings__label">{t('Notificaciones de prueba, cada')}</h2>
              <Pills
                name="tests"
                options={TEST_EVERY.map((n) => ({
                  value: n,
                  title: n ? t('{n} s', { n }) : t('Nunca'),
                }))}
                value={every}
                onFocus={reveal}
                onChange={testEvery.set}
              />
            </>
          )}
          <p class="settings__note settings__version">
            <Logo height={28} /> {APP_NAME} {__VERSION__}
          </p>
        </>
      )}
    </ScrollArea>
  );
}
