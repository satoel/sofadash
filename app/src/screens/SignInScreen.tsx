import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { FullKeyboard } from '../components/FullKeyboard';
import { t, trail, type Text } from '../i18n';
import { Screen } from '../navigation/Screen';
import { parentOf } from '../routes';
import { messageOf } from '../services/errors';
import { houseAddress } from '../services/home-assistant/address';
import type { SignIn } from '../services/home-assistant/sign-in';
import { ScreenHeader } from './ScreenHeader';
import { Action } from './settings/controls';

type Field = 'address' | 'username' | 'password' | 'code';

const FIELDS: Field[] = ['address', 'username', 'password', 'code'];

const TITLES: Record<Field, Text> = {
  address: 'Dirección de Home Assistant',
  username: 'Usuario',
  password: 'Contraseña',
  code: 'Código de verificación',
};

/** The last character only, so that one can check what was just typed. */
function masked(text: string): string {
  return text.slice(0, -1).replace(/./g, '•') + text.slice(-1);
}

/** Links Home Assistant without a phone: everything is typed with the remote. */
export function SignInScreen({ from }: { from: 'settings' | 'setup' }) {
  const { home, settings, goTo } = useApp();
  const [field, setField] = useState<Field>('address');
  const [values, setValues] = useState({
    address: settings.get().homeAssistant.url.replace(/^http:\/\//, ''),
    username: '',
    password: '',
    code: '',
  });
  const [submitCode, setSubmitCode] = useState<{ submit(code: string): Promise<SignIn> } | null>(
    null,
  );
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const value = values[field];
  const change = (text: string) => {
    setProblem('');
    setValues((old) => ({ ...old, [field]: text }));
  };

  async function follow(step: Promise<SignIn>): Promise<void> {
    setIsBusy(true);
    setProblem('');
    try {
      const reached = await step;
      if (reached.status === 'wrong') {
        setProblem(t('No es correcto. Probá de nuevo.'));
      } else if (reached.status === 'code') {
        setSubmitCode(reached);
        setField('code');
      } else {
        await home.link(reached.result);
        goTo(parentOf({ name: 'sign-in', from })!);
      }
    } catch (error) {
      console.error('Could not sign in to Home Assistant', error);
      const reason = messageOf(error);
      const url = houseAddress(values.address);
      setProblem(`${t('La tele no se pudo conectar con {url}.', { url: url || '' })} (${reason})`);
    }
    setIsBusy(false);
  }

  function next(): void {
    if (isBusy) return;
    const url = houseAddress(values.address);
    if (!url) {
      setField('address');
      return setProblem(t('Esa dirección no es válida.'));
    }
    if (field === 'address') return setField('username');
    if (field === 'username') return setField('password');
    if (field === 'code') return void follow(submitCode!.submit(values.code.trim()));
    void follow(home.signIn(url, values.username.trim(), values.password));
  }

  const previous = FIELDS[FIELDS.indexOf(field) - 1];
  const isLast = field === 'password' || field === 'code';
  return (
    <Screen name="sign-in" startsOver>
      <ScreenHeader path={trail('Inicio', 'Ajustes', 'Home Assistant')} title={t(TITLES[field])} />
      <div class="typing">
        <div class="typing__keyboard">
          <div class="typing__text">
            <span class="typing__line">
              {field === 'password' ? masked(value) : value}
              {!value && field === 'address' && (
                <span class="typing__placeholder">192.168.0.10</span>
              )}
            </span>
          </div>
          <FullKeyboard
            onType={(text) => change(value + text)}
            onDelete={() => change(value.slice(0, -1))}
          />
        </div>
        <div class="typing__side">
          <Action
            id="next"
            title={isBusy ? t('Conectando…') : t(isLast ? 'Entrar' : 'Siguiente')}
            onPress={next}
          />
          {previous && (
            <Action id="previous" title={t('Atrás')} onPress={() => setField(previous)} />
          )}
          {field === 'password' && <p class="typing__hint">{t('La contraseña no se guarda.')}</p>}
          {problem && <p class="typing__hint sign-in__problem">{problem}</p>}
        </div>
      </div>
    </Screen>
  );
}
