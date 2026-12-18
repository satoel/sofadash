import { t } from '../../i18n';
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
      <h2 class="label">{t('Al abrir una entrada')}</h2>
      <OpenModeChoices />
      {hdmi.openMode === 'direct' && (
        <div class="inputs settings__row">
          <Toggle
            id="directAlerts"
            title={t('Avisos importantes en modo directo')}
            text={t('El timbre, la alarma y los avisos con prioridad alta traen {app} al frente', {
              app: APP_NAME,
            })}
            on={hdmi.directAlerts}
            onPress={() => settings.update('hdmi', { directAlerts: !hdmi.directAlerts })}
          />
        </div>
      )}
      <h2 class="label settings__label">{t('Vista previa')}</h2>
      <div class="inputs">
        <Toggle
          id="livePreview"
          title={t('Imagen en vivo')}
          text={t('En la tarjeta de la entrada, en Inicio')}
          on={hdmi.livePreview}
          onPress={() => settings.update('hdmi', { livePreview: !hdmi.livePreview })}
        />
        <Toggle
          id="floating"
          title={t('Imagen flotante')}
          text={t('En chico, también en las demás pantallas')}
          on={hdmi.floating}
          onPress={() => settings.update('hdmi', { floating: !hdmi.floating })}
        />
      </div>
      <h2 class="label settings__label">{t('Sonido de la vista previa')}</h2>
      <SoundChoices />
      <h2 class="label settings__label">{t('Entradas')}</h2>
      <div class="inputs">
        {sources
          .slice()
          .sort((a, b) => a.number - b.number)
          .map((source) => (
            <Action
              key={source.id}
              id={`source:${source.id}`}
              title={portName(source)}
              text={source.hasSignal ? t('Con señal') : t('Sin señal')}
              value={hdmi.names[source.id] || t('Sin nombre')}
              onPress={() => goTo({ name: 'source-menu', sourceId: source.id, from: 'settings' })}
            />
          ))}
      </div>
    </>
  );
}

export function OpenModeChoices() {
  const { settings } = useApp();
  const { hdmi } = useStore(settings);
  return (
    <div class="row">
      <Choice
        id="mode:overlay"
        title={t('Con avisos (overlay)')}
        text={t(
          'La entrada se ve dentro de {app} y los avisos de Home Assistant aparecen encima. El dispositivo se maneja con su propio control.',
          { app: APP_NAME },
        )}
        on={hdmi.openMode === 'overlay'}
        onPress={() => settings.update('hdmi', { openMode: 'overlay' })}
      />
      <Choice
        id="mode:direct"
        title={t('HDMI directo')}
        text={t(
          '{app} le pasa la entrada a la tele, sin nada en el medio. Sin avisos encima. Usalo si notás latencia.',
          { app: APP_NAME },
        )}
        on={hdmi.openMode === 'direct'}
        onPress={() => settings.update('hdmi', { openMode: 'direct' })}
      />
    </div>
  );
}

export function SoundChoices() {
  const { settings } = useApp();
  const { hdmi } = useStore(settings);
  return (
    <div class="row">
      {SOUNDS.map(({ value, title }) => (
        <Choice
          key={value}
          id={`sound:${value}`}
          title={t(title)}
          on={hdmi.sound === value}
          onPress={() => settings.update('hdmi', { sound: value })}
        />
      ))}
    </div>
  );
}
