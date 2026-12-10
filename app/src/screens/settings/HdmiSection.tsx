import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { portName } from '../../services/source-names';
import { useStore } from '../../services/store';
import { Action, Choice, Toggle } from './controls';

const SOUNDS = [
  { value: 'focus', title: 'Al enfocar la entrada' },
  { value: 'always', title: 'Siempre' },
  { value: 'never', title: 'Nunca' },
] as const;

export function HdmiSection() {
  const { hdmi: inputs, settings, goTo } = useApp();
  const { hdmi } = useStore(settings);
  const { sources } = useStore(inputs.store);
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
      <h2 class="label settings__label">Vista previa</h2>
      <Toggle
        id="livePreview"
        title="Imagen en vivo"
        text="Muestra lo que pasa en la entrada aunque no la abras"
        on={hdmi.livePreview}
        onPress={() => settings.update('hdmi', { livePreview: !hdmi.livePreview })}
      />
      <h2 class="label settings__label">Sonido de la vista previa</h2>
      <div class="row">
        {SOUNDS.map(({ value, title }) => (
          <Choice
            key={value}
            id={`sound:${value}`}
            title={title}
            on={hdmi.sound === value}
            onPress={() => settings.update('hdmi', { sound: value })}
          />
        ))}
      </div>
      <h2 class="label settings__label">Entradas</h2>
      <div class="inputs">
        {sources
          .slice()
          .sort((a, b) => a.number - b.number)
          .map((source) => (
            <Action
              key={source.id}
              id={`source:${source.id}`}
              title={portName(source)}
              text={source.hasSignal ? 'Con señal' : 'Sin señal'}
              value={hdmi.names[source.id] || 'Sin nombre'}
              onPress={() => goTo({ name: 'source-menu', sourceId: source.id, from: 'settings' })}
            />
          ))}
      </div>
    </>
  );
}
