import { useApp } from '../app-context';
import { t, trail } from '../i18n';
import { describe } from '../services/errors';
import { pcAddress } from '../services/moonlight/pc';
import { FormScreen } from './FormScreen';

/** Finds the PC and its games, with the user and password of Sunshine's web page. */
export function MoonlightSetupScreen() {
  const { moonlight, settings, goTo } = useApp();

  async function submit(values: Record<string, string>): Promise<string | null> {
    const host = pcAddress(values.address || '')!;
    try {
      await moonlight.setUp(host, (values.username || '').trim(), values.password || '');
      goTo({ name: 'settings', section: 'moonlight' });
      return null;
    } catch (error) {
      console.error('Could not read Sunshine', error);
      const reason = describe(error);
      if (reason.indexOf('no-sunshine') >= 0) {
        return t('No encontré Sunshine en {host}. ¿Está prendida la PC?', { host });
      }
      if (/\b401\b/.test(reason)) return t('No es correcto. Probá de nuevo.');
      return `${t('La tele no se pudo conectar con {url}.', { url: host })} (${reason})`;
    }
  }

  return (
    <FormScreen
      name="moonlight-setup"
      path={trail('Inicio', 'Ajustes', 'Moonlight')}
      fields={[
        {
          id: 'address',
          title: 'Dirección de la PC',
          placeholder: '192.168.0.20',
          initial: settings.get().moonlight.host,
          hint: 'La PC tiene que estar prendida, con Sunshine.',
        },
        { id: 'username', title: 'Usuario de Sunshine' },
        {
          id: 'password',
          title: 'Contraseña de Sunshine',
          isSecret: true,
          hint: 'Solo para leer la lista de juegos: la contraseña no se guarda.',
        },
      ]}
      check={(id, value) =>
        id === 'address' && !pcAddress(value) ? t('Esa dirección no es válida.') : null
      }
      onSubmit={submit}
    />
  );
}
