import { useState } from 'preact/hooks';
import { useApp } from '../../app-context';
import { APP_NAME } from '../../brand';
import { t, type Text } from '../../i18n';
import type { PcStatus } from '../../services/moonlight';
import { useStore } from '../../services/store';
import { Action, Toggle } from './controls';

const STATUS: Record<PcStatus, Text> = {
  off: 'Apagado',
  checking: 'Buscando la PC…',
  on: 'PC prendida',
  asleep: 'PC apagada',
  waking: 'Prendiendo la PC…',
};

export function MoonlightSection() {
  const { moonlight, settings, home, goTo } = useApp();
  const { status } = useStore(moonlight.store);
  const options = useStore(settings).moonlight;
  const isHouseLinked = useStore(home.store).isLinked;
  const [isSure, setIsSure] = useState(false);

  const setUp = () => goTo({ name: 'moonlight-setup' });
  const note = (
    <p class="settings__note">
      {t(
        'Necesita Moonlight 1.15 o más nueva (la de Ndriqim Lahu) en la tele, ya emparejada con la PC, y Sunshine en la PC.',
      )}
    </p>
  );
  if (!options.serverUid) {
    return (
      <>
        <Action
          id="set-up"
          title={t('Buscar la PC')}
          text={t('Con el usuario y la contraseña de Sunshine')}
          onPress={setUp}
        />
        <p class="settings__note">
          {t('Es opcional: {app} funciona igual sin Moonlight.', { app: APP_NAME })}
        </p>
        {note}
      </>
    );
  }
  const { enabled, host, hostName, apps, wake } = options;
  return (
    <>
      <Toggle
        id="enabled"
        title={t('Usar Moonlight')}
        text={enabled ? `${t(STATUS[status])} · ${hostName || host}` : t(STATUS.off)}
        on={enabled}
        onPress={() => settings.update('moonlight', { enabled: !enabled })}
      />
      {enabled && (
        <div class="inputs">
          <Action
            id="games"
            title={t('Actualizar la lista de juegos')}
            text={t('Juegos en la lista: {count}', { count: apps.length })}
            onPress={setUp}
          />
          <Action
            id="wake"
            title={t('Botón para prender la PC')}
            text={wake ? wake.name : t(isHouseLinked ? 'Ninguno' : 'Necesita Home Assistant')}
            onPress={() => isHouseLinked && goTo({ name: 'moonlight-wake' })}
          />
        </div>
      )}
      <h2 class="label settings__label">{t('Conexión')}</h2>
      <div class="inputs">
        <Action
          id="forget"
          title={t('Olvidar la PC')}
          text={isSure ? t('Apretá OK otra vez para borrar la PC de esta tele') : undefined}
          onPress={() => {
            if (isSure) moonlight.forget();
            setIsSure(!isSure);
          }}
        />
      </div>
      {note}
    </>
  );
}
