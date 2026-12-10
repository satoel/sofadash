import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import type { HomeStatus } from '../../services/home-assistant';
import { useStore } from '../../services/store';
import { Action, Toggle } from './controls';

const STATUS: Record<HomeStatus, string> = {
  off: 'Apagado',
  connecting: 'Conectando…',
  connected: 'Conectado',
  offline: 'Sin conexión, reintentando',
  rejected: 'Ya no acepta la conexión: volvé a vincular',
};

export function HouseSection() {
  const { home, settings, goTo } = useApp();
  const { status, isLinked } = useStore(home.store);
  const { homeAssistant } = useStore(settings);
  const [isSure, setIsSure] = useState(false);

  const link = () => goTo({ name: 'link' });
  if (!isLinked) {
    return (
      <>
        <Action
          id="link"
          title="Vincular Home Assistant"
          text="Con un código QR y el celular"
          onPress={link}
        />
        <p class="settings__note">Es opcional: {APP_NAME} funciona igual sin Home Assistant.</p>
      </>
    );
  }
  const { url, enabled } = homeAssistant;
  return (
    <>
      <Toggle
        id="enabled"
        title="Usar Home Assistant"
        text={enabled ? `${STATUS[status]} · ${url.replace(/^https?:\/\//, '')}` : STATUS.off}
        on={enabled}
        onPress={() => settings.update('homeAssistant', { enabled: !enabled })}
      />
      <Action id="link" title="Volver a vincular" onPress={link} />
      <Action
        id="forget"
        title="Olvidar Home Assistant"
        text={isSure ? 'Apretá OK otra vez para borrar la conexión de esta tele' : undefined}
        onPress={() => {
          if (isSure) home.forget();
          setIsSure(!isSure);
        }}
      />
      <p class="settings__note">En el Inicio, OK prende o apaga. Para una cerradura, mantené OK.</p>
    </>
  );
}
