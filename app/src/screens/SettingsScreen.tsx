import { useApp } from '../app-context';
import { APP_NAME } from '../brand';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { Screen } from '../navigation/Screen';
import type { HdmiSettings } from '../services/settings';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

const MODES: Array<{ mode: HdmiSettings['openMode']; title: string; text: string }> = [
  {
    mode: 'overlay',
    title: 'Con avisos (overlay)',
    text: `La entrada se ve dentro de ${APP_NAME} y los avisos de Home Assistant aparecen encima. El dispositivo se maneja con su propio control.`,
  },
  {
    mode: 'direct',
    title: 'HDMI directo',
    text: `${APP_NAME} le pasa la entrada a la tele, sin nada en el medio. Sin avisos encima. Usalo si notás latencia.`,
  },
];

const TOGGLES: Array<{ key: 'livePreview' | 'soundOnFocus'; title: string; text: string }> = [
  {
    key: 'livePreview',
    title: 'Imagen en vivo en la tarjeta',
    text: 'Muestra lo que pasa en la entrada aunque no la abras',
  },
  {
    key: 'soundOnFocus',
    title: 'Sonido al enfocar la tarjeta',
    text: 'Se escucha solo mientras el foco está sobre la entrada',
  },
];

export function SettingsScreen() {
  const { settings } = useApp();
  const { hdmi } = useStore(settings);
  return (
    <Screen name="settings">
      <ScreenHeader path="Inicio / Ajustes" title="Entradas HDMI" />
      <div class="settings">
        <nav class="settings__menu">
          <div class="settings__section">Entradas HDMI</div>
        </nav>
        <div class="settings__content">
          <h2 class="label">Al abrir una entrada</h2>
          <div class="row">
            {MODES.map(({ mode, title, text }) => (
              <Card
                key={mode}
                id={`mode:${mode}`}
                className={`choice${hdmi.openMode === mode ? ' is-on' : ''}`}
                onPress={() => settings.updateHdmi({ openMode: mode })}
              >
                <div class="choice__title">
                  <b>{title}</b>
                  <Icon name={hdmi.openMode === mode ? 'check' : 'circle'} size={32} />
                </div>
                <p class="choice__text">{text}</p>
              </Card>
            ))}
          </div>
          <h2 class="label settings__label">Vista previa en Inicio</h2>
          {TOGGLES.map(({ key, title, text }) => (
            <Card
              key={key}
              id={key}
              className={`toggle${hdmi[key] ? ' is-on' : ''}`}
              onPress={() => settings.updateHdmi({ [key]: !hdmi[key] })}
            >
              <div>
                <b class="toggle__title">{title}</b>
                <span class="toggle__text">{text}</span>
              </div>
              <span class="switch" />
            </Card>
          ))}
        </div>
      </div>
    </Screen>
  );
}
