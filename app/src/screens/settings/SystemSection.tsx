import { APP_NAME } from '../../brand';
import { debugPanel } from '../../debug/panel';
import { useStore } from '../../services/store';
import { Toggle } from './controls';

export function SystemSection() {
  const on = useStore(debugPanel);
  return (
    <>
      <h2 class="label">Diagnóstico</h2>
      <Toggle
        id="debug"
        title="Panel de diagnóstico"
        text="También con ↑ ↑ ↓ ↓ ← → ← → en cualquier pantalla"
        on={on}
        onPress={() => debugPanel.set(!on)}
      />
      <p class="settings__note">
        {APP_NAME} {__VERSION__}
      </p>
    </>
  );
}
