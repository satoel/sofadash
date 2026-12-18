import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { t, type Text } from '../../i18n';
import type { JellyfinStatus } from '../../services/jellyfin';
import { useStore } from '../../services/store';
import { Action, Choice, Toggle } from './controls';

const STATUS: Record<JellyfinStatus, Text> = {
  off: 'Apagado',
  loading: 'Conectando…',
  ready: 'Conectado',
  offline: 'Sin conexión, reintentando',
  rejected: 'Ya no acepta la conexión: volvé a entrar',
};

export function JellyfinSection() {
  const { jellyfin, settings, goTo } = useApp();
  const { status, isLinked } = useStore(jellyfin.store);
  const options = useStore(settings).jellyfin;
  const [isSure, setIsSure] = useState(false);

  const quick = () => goTo({ name: 'jellyfin-sign-in', method: 'quick' });
  const password = () => goTo({ name: 'jellyfin-sign-in', method: 'password' });
  if (!isLinked) {
    return (
      <>
        <Action
          id="quick"
          title={t('Entrar con Quick Connect')}
          text={t('Con un código que aprobás en el celular')}
          onPress={quick}
        />
        <Action
          id="password"
          title={t('Entrar con usuario y contraseña')}
          text={t('Todo desde la tele')}
          onPress={password}
        />
        <p class="settings__note">
          {t('Es opcional: {app} funciona igual sin {name}.', { app: APP_NAME, name: 'Jellyfin' })}
        </p>
      </>
    );
  }
  const { enabled, url, userName } = options;
  const where = `${userName} · ${url.replace(/^https?:\/\//, '')}`;
  return (
    <>
      <Toggle
        id="enabled"
        title={t('Usar Jellyfin')}
        text={enabled ? `${t(STATUS[status])} · ${where}` : t(STATUS.off)}
        on={enabled}
        onPress={() => settings.update('jellyfin', { enabled: !enabled })}
      />
      {enabled && (
        <>
          <h2 class="label settings__label">{t('Pantalla Jellyfin')}</h2>
          <div class="inputs">
            <Toggle
              id="showResume"
              title={t('Seguir viendo')}
              on={options.showResume}
              onPress={() => settings.update('jellyfin', { showResume: !options.showResume })}
            />
            <Toggle
              id="showLatest"
              title={t('Agregado hace poco')}
              on={options.showLatest}
              onPress={() => settings.update('jellyfin', { showLatest: !options.showLatest })}
            />
          </div>
          <h2 class="label settings__label">{t('Al apretar OK')}</h2>
          <div class="inputs">
            <Choice
              id="open-sofadash"
              title={t('Reproducir en {app}', { app: APP_NAME })}
              text={t('Mantené OK para abrir la app de Jellyfin')}
              on={options.openWith === 'sofadash'}
              onPress={() => settings.update('jellyfin', { openWith: 'sofadash' })}
            />
            <Choice
              id="open-app"
              title={t('Abrir la app de Jellyfin')}
              text={t('Mantené OK para reproducir en {app}', { app: APP_NAME })}
              on={options.openWith === 'app'}
              onPress={() => settings.update('jellyfin', { openWith: 'app' })}
            />
          </div>
        </>
      )}
      <h2 class="label settings__label">{t('Conexión')}</h2>
      <div class="inputs">
        <Action id="quick" title={t('Volver a entrar')} onPress={quick} />
        <Action
          id="forget"
          title={t('Olvidar Jellyfin')}
          text={isSure ? t('Apretá OK otra vez para borrar la conexión de esta tele') : undefined}
          onPress={() => {
            if (isSure) jellyfin.forget();
            setIsSure(!isSure);
          }}
        />
      </div>
    </>
  );
}
