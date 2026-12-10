import { useApp } from '../app-context';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import { eraseAll } from '../services/storage';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

/** Leaves everything as if the app had just been installed. */
export function ResetScreen() {
  const { hdmi, goTo } = useApp();

  function reset(): void {
    // Gives the sound of the TV back first: what remembers it was muted is about to be erased.
    hdmi.suspend();
    eraseAll();
    location.reload();
  }

  return (
    <Screen name="reset" startsOver>
      <ScreenHeader path={trail('Inicio', 'Ajustes')} title={t('Restablecer de fábrica')} />
      <div class="menu">
        <p class="reset__text">
          {t(
            'Se borran los temas, las apps fijadas, los nombres de las entradas y la conexión con Home Assistant. No se puede deshacer.',
          )}
        </p>
        <Action
          id="cancel"
          title={t('Cancelar')}
          onPress={() => goTo({ name: 'settings', section: 'system' })}
        />
        <Action id="erase" title={t('Borrar todo y empezar de nuevo')} onPress={reset} />
      </div>
    </Screen>
  );
}
