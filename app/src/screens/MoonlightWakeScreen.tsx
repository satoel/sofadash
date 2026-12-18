import { useApp } from '../app-context';
import { t, trail } from '../i18n';
import { isWaker } from '../services/moonlight/pc';
import { useStore } from '../services/store';
import { EntityPickerScreen } from './EntityPickerScreen';

/** Chooses what, in Home Assistant, turns the PC on: Wake on LAN, a switch or a script. */
export function MoonlightWakeScreen() {
  const { settings, goTo } = useApp();
  const chosen = useStore(settings).moonlight.wake;
  return (
    <EntityPickerScreen
      name="moonlight-wake"
      path={trail('Inicio', 'Ajustes', 'Moonlight')}
      title={t('Botón para prender la PC')}
      isListed={isWaker}
      chosen={chosen}
      onChoose={(wake) => {
        settings.update('moonlight', { wake });
        goTo({ name: 'settings', section: 'moonlight' });
      }}
    />
  );
}
