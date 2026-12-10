import { t, type Text } from '../../i18n';
import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import type { HomeStatus } from '../../services/home-assistant';
import { useStore } from '../../services/store';
import { Action, Toggle } from './controls';

const STATUS: Record<HomeStatus, Text> = {
  off: 'Apagado',
  connecting: 'Conectando…',
  connected: 'Conectado',
  offline: 'Sin conexión, reintentando',
  rejected: 'Ya no acepta la conexión: volvé a vincular',
};

export function HouseSection({ from = 'settings' }: { from?: 'settings' | 'setup' }) {
  const { home, settings, goTo } = useApp();
  const { status, isLinked } = useStore(home.store);
  const { homeAssistant } = useStore(settings);
  const [isSure, setIsSure] = useState(false);

  const link = () => goTo({ name: 'link', from });
  if (!isLinked) {
    return (
      <>
        <Action
          id="link"
          title={t('Vincular Home Assistant')}
          text={t('Con un código QR y el celular')}
          onPress={link}
        />
        <Action
          id="sign-in"
          title={t('Vincular desde la tele')}
          text={t('Con tu usuario y contraseña, sin celular')}
          onPress={() => goTo({ name: 'sign-in', from })}
        />
        <p class="settings__note">
          {t('Es opcional: {app} funciona igual sin Home Assistant.', { app: APP_NAME })}
        </p>
      </>
    );
  }
  const { url, enabled } = homeAssistant;
  return (
    <>
      <Toggle
        id="enabled"
        title={t('Usar Home Assistant')}
        text={enabled ? `${t(STATUS[status])} · ${url.replace(/^https?:\/\//, '')}` : t(STATUS.off)}
        on={enabled}
        onPress={() => settings.update('homeAssistant', { enabled: !enabled })}
      />
      <Action id="link" title={t('Volver a vincular')} onPress={link} />
      <Action
        id="forget"
        title={t('Olvidar Home Assistant')}
        text={isSure ? t('Apretá OK otra vez para borrar la conexión de esta tele') : undefined}
        onPress={() => {
          if (isSure) home.forget();
          setIsSure(!isSure);
        }}
      />
      <p class="settings__note">
        {t('En el Inicio, OK prende o apaga. Para una cerradura, mantené OK.')}
      </p>
    </>
  );
}
