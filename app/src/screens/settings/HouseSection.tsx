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

const SHOWN = [
  { key: 'showTiles', title: 'Tarjetas de la casa' },
  { key: 'showScenes', title: 'Escenas' },
  { key: 'showLightsOn', title: 'Luces encendidas' },
  { key: 'showStatus', title: 'Estado de la conexión' },
] as const;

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
          {t('Es opcional: {app} funciona igual sin {name}.', {
            app: APP_NAME,
            name: 'Home Assistant',
          })}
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
      {enabled && (
        <>
          <h2 class="label settings__label">{t('En el Inicio')}</h2>
          <div class="inputs">
            <Action
              id="edit"
              title={t('Qué se ve en el Inicio')}
              text={t('Elegí, agrupá y ordená tus dispositivos')}
              onPress={() => goTo({ name: 'house-editor' })}
            />
            <Action
              id="scenes"
              title={t('Elegir escenas')}
              text={t('Cuáles se ven, y en qué orden')}
              onPress={() => goTo({ name: 'house-order', pick: 'scenes' })}
            />
            {SHOWN.map(({ key, title }) => (
              <Toggle
                key={key}
                id={key}
                title={t(title)}
                on={homeAssistant[key]}
                onPress={() => settings.update('homeAssistant', { [key]: !homeAssistant[key] })}
              />
            ))}
          </div>
          <h2 class="label settings__label">{t('Pantalla Casa')}</h2>
          <div class="inputs">
            <Toggle
              id="showRooms"
              title={t('Usar la pantalla Casa')}
              on={homeAssistant.showRooms}
              onPress={() =>
                settings.update('homeAssistant', { showRooms: !homeAssistant.showRooms })
              }
            />
            {homeAssistant.showRooms && (
              <Action
                id="rooms"
                title={t('Elegir ambientes')}
                onPress={() => goTo({ name: 'house-order', pick: 'rooms' })}
              />
            )}
          </div>
          <h2 class="label settings__label">{t('Modo ambiente')}</h2>
          <div class="inputs">
            <Toggle
              id="showAmbient"
              title={t('Casa en modo ambiente')}
              text={t('Luces y puertas en el modo ambiente')}
              on={homeAssistant.showAmbient}
              onPress={() =>
                settings.update('homeAssistant', { showAmbient: !homeAssistant.showAmbient })
              }
            />
          </div>
        </>
      )}
      <h2 class="label settings__label">{t('Conexión')}</h2>
      <div class="inputs">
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
      </div>
      <p class="settings__note">{t('En el Inicio, OK prende o apaga. Mantené OK para ver más.')}</p>
    </>
  );
}
