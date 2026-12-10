import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { useStore } from '../../services/store';
import { Choice, Toggle } from './controls';

export function HdmiSection() {
  const { settings } = useApp();
  const { hdmi } = useStore(settings);
  return (
    <>
      <h2 class="label">Al abrir una entrada</h2>
      <div class="row">
        <Choice
          id="mode:overlay"
          title="Con avisos (overlay)"
          text={`La entrada se ve dentro de ${APP_NAME} y los avisos de Home Assistant aparecen encima. El dispositivo se maneja con su propio control.`}
          on={hdmi.openMode === 'overlay'}
          onPress={() => settings.update('hdmi', { openMode: 'overlay' })}
        />
        <Choice
          id="mode:direct"
          title="HDMI directo"
          text={`${APP_NAME} le pasa la entrada a la tele, sin nada en el medio. Sin avisos encima. Usalo si notás latencia.`}
          on={hdmi.openMode === 'direct'}
          onPress={() => settings.update('hdmi', { openMode: 'direct' })}
        />
      </div>
      <h2 class="label settings__label">Vista previa en Inicio</h2>
      <Toggle
        id="livePreview"
        title="Imagen en vivo en la tarjeta"
        text="Muestra lo que pasa en la entrada aunque no la abras"
        on={hdmi.livePreview}
        onPress={() => settings.update('hdmi', { livePreview: !hdmi.livePreview })}
      />
      <Toggle
        id="soundOnFocus"
        title="Sonido al enfocar la tarjeta"
        text="Se escucha solo mientras el foco está sobre la entrada"
        on={hdmi.soundOnFocus}
        onPress={() => settings.update('hdmi', { soundOnFocus: !hdmi.soundOnFocus })}
      />
    </>
  );
}
