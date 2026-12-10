import { useApp } from '../../app-context';
import { Card } from '../../components/Card';
import { t } from '../../i18n';
import { sourceName } from '../../services/source-names';
import { useStore } from '../../services/store';
import { Action, Choice, Toggle } from './controls';

const MINUTES = [1, 2, 5, 10, 15, 30];

export function ScreensaverSection() {
  const { hdmi, settings, showScreensaver } = useApp();
  const { screensaver, hdmi: inputs } = useStore(settings);
  const { sources, seen } = useStore(hdmi.store);
  const { enabled, minutes, background, showNotices } = screensaver;
  // The chosen one stays in the list, whatever happens to it.
  const listed = sources.filter(({ id }) => seen.indexOf(id) >= 0 || id === background);
  return (
    <>
      <Toggle
        id="enabled"
        title={t('Usar protector de pantalla')}
        text={t('La hora, la temperatura y las notificaciones, y nada más')}
        on={enabled}
        onPress={() => settings.update('screensaver', { enabled: !enabled })}
      />
      {enabled && (
        <>
          <h2 class="label settings__label">{t('Aparece sin tocar el control por')}</h2>
          <div class="pills">
            {MINUTES.map((value) => (
              <Card
                key={value}
                id={`minutes:${value}`}
                className={`pill background-mode${value === minutes ? ' is-on' : ''}`}
                onPress={() => settings.update('screensaver', { minutes: value })}
              >
                {t('{n} min', { n: value })}
              </Card>
            ))}
          </div>
          <h2 class="label">{t('Fondo')}</h2>
          <div class="names">
            <Choice
              id="background:theme"
              title={t('El del tema')}
              on={background === 'theme'}
              onPress={() => settings.update('screensaver', { background: 'theme' })}
            />
            {listed.map((source) => (
              <Choice
                key={source.id}
                id={`background:${source.id}`}
                title={sourceName(source, inputs.names)}
                on={background === source.id}
                onPress={() => settings.update('screensaver', { background: source.id })}
              />
            ))}
          </div>
          <p class="settings__note">{t('Si la entrada no tiene señal, se usa el del tema.')}</p>
          <div class="settings__row">
            <Toggle
              id="notices"
              title={t('Notificaciones')}
              text={t('Las de la campanita de Home Assistant')}
              on={showNotices}
              onPress={() => settings.update('screensaver', { showNotices: !showNotices })}
            />
            <Action id="try" title={t('Probar ahora')} onPress={showScreensaver} />
          </div>
        </>
      )}
    </>
  );
}
