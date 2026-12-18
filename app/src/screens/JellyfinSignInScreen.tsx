import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import { jellyfinAddress } from '../services/jellyfin/api';
import type { QuickConnect } from '../services/jellyfin';
import { describe } from '../platform/linker';
import { type FormField, FormScreen } from './FormScreen';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

const PATH = () => trail('Inicio', 'Ajustes', 'Jellyfin');

/** Signs in to Jellyfin with the remote: with a code approved elsewhere, or a password. */
export function JellyfinSignInScreen({ method }: { method: 'password' | 'quick' }) {
  const { jellyfin, settings, goTo } = useApp();
  const [quick, setQuick] = useState<QuickConnect | null>(null);
  const [problem, setProblem] = useState('');
  const back = () => goTo({ name: 'settings', section: 'jellyfin' });

  useEffect(() => () => quick?.cancel(), [quick]);

  const fields: FormField[] = [
    {
      id: 'address',
      title: 'Dirección de Jellyfin',
      placeholder: '192.168.0.10:8096',
      initial: settings.get().jellyfin.url.replace(/^http:\/\//, ''),
    },
  ];
  if (method === 'password') {
    fields.push({ id: 'username', title: 'Usuario' });
    fields.push({
      id: 'password',
      title: 'Contraseña',
      isSecret: true,
      hint: 'La contraseña no se guarda.',
    });
  }

  const failed = (url: string, error: unknown) =>
    `${t('La tele no se pudo conectar con {url}.', { url })} (${describe(error)})`;

  async function submit(values: Record<string, string>): Promise<string | null> {
    const url = jellyfinAddress(values.address || '')!;
    try {
      if (method === 'password') {
        const result = await jellyfin.signIn(
          url,
          (values.username || '').trim(),
          values.password || '',
        );
        if (result === 'wrong') return t('No es correcto. Probá de nuevo.');
        back();
        return null;
      }
      const started = await jellyfin.quickConnect(url);
      setQuick(started);
      started.done.then(back, (error) => {
        if (describe(error).indexOf('cancelled') < 0) setProblem(failed(url, error));
      });
      return null;
    } catch (error) {
      console.error('Could not sign in to Jellyfin', error);
      return failed(url, error);
    }
  }

  if (quick) {
    return (
      <Screen name="jellyfin-code" startsOver>
        <ScreenHeader path={PATH()} title={t('Aprobá este código')} />
        <div class="quick-connect">
          <p class="quick-connect__code">{quick.code}</p>
          <p class="settings__note">
            {t(
              'En la app de Jellyfin del celular o la compu: tu usuario › Quick Connect, y escribí el código.',
            )}
          </p>
          {problem && <p class="typing__hint sign-in__problem">{problem}</p>}
          <Action id="cancel" title={t('Cancelar')} onPress={back} />
        </div>
      </Screen>
    );
  }
  return (
    <FormScreen
      name="jellyfin-sign-in"
      path={PATH()}
      fields={fields}
      check={(id, value) =>
        id === 'address' && !jellyfinAddress(value) ? t('Esa dirección no es válida.') : null
      }
      onSubmit={submit}
    />
  );
}
