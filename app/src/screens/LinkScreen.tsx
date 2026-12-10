import { currentLanguage, t, trail, type Text } from '../i18n';
import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { QrCode } from '../components/QrCode';
import { Screen } from '../navigation/Screen';
import { parentOf } from '../routes';
import { ScreenHeader } from './ScreenHeader';

const POLL_MS = 1500;

type Stage = 'starting' | 'waiting' | 'opened' | 'connecting' | 'expired' | 'no-service' | 'failed';

const TEXTS: Record<Stage, Text> = {
  starting: 'Preparando el código…',
  waiting: 'Esperando el celular…',
  opened: 'Seguí en el celular…',
  connecting: 'Conectando con Home Assistant…',
  expired: 'El código venció.',
  'no-service': 'La tele no pudo mostrar el código.',
  failed: 'Home Assistant no aceptó la conexión.',
};

const isOver = (stage: Stage) =>
  stage === 'expired' || stage === 'no-service' || stage === 'failed';

function random(bytes: number): number[] {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)));
}
const newPin = () =>
  random(4)
    .map((value) => value % 10)
    .join('');
const newSecret = () =>
  random(16)
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');

export function LinkScreen({ from }: { from: 'settings' | 'setup' }) {
  const { home, linker, goTo } = useApp();
  const back = parentOf({ name: 'link', from })!;
  const [problem, setProblem] = useState('');
  const [round, setRound] = useState(0);
  const [pin, setPin] = useState('');
  const [origin, setOrigin] = useState('');
  const [stage, setStage] = useState<Stage>('starting');

  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const freshPin = newPin();
    const secret = newSecret();
    setPin(freshPin);
    setOrigin('');
    setStage('starting');
    setProblem('');

    function fail(how: Stage, error: unknown): void {
      console.error('Could not link Home Assistant', error);
      if (!current) return;
      setStage(how);
      setProblem(error instanceof Error ? error.message : String(error));
    }

    async function poll(): Promise<void> {
      const { status, result } = await linker.poll(secret);
      if (!current) return;
      if (status === 'gone') return setStage('expired');
      if (status === 'done' && result) {
        setStage('connecting');
        try {
          await home.link(result);
        } catch (error) {
          return fail('failed', error);
        }
        if (current) goTo(back);
        return;
      }
      setStage(status === 'opened' ? 'opened' : 'waiting');
      timer = setTimeout(pollAgain, POLL_MS);
    }
    // The service goes away with the code.
    const pollAgain = () => void poll().catch((error) => fail('expired', error));

    linker
      .start(freshPin, secret, currentLanguage())
      .then((url) => {
        if (!current) return;
        setOrigin(url);
        pollAgain();
      })
      .catch((error) => fail('no-service', error));

    return () => {
      current = false;
      if (timer !== undefined) clearTimeout(timer);
      linker.stop(secret).catch(() => {});
    };
  }, [round]);

  const showsCode = origin !== '' && !isOver(stage) && stage !== 'connecting';
  return (
    <Screen name="link" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Home Assistant')}
        title={t('Conectá tu Home Assistant')}
      />
      <div class="link">
        <div class="link__steps">
          <p class="link__intro">
            {t('La tele no te pide escribir nada: hacelo desde el celular.')}
          </p>
          <ol>
            <li>{t('Escaneá el código, con el celular en el mismo Wi-Fi.')}</li>
            <li>{t('Poné la dirección de tu Home Assistant.')}</li>
            <li>{t('Entrá con tu usuario, como siempre.')}</li>
          </ol>
          <p class={`link__status${isOver(stage) ? ' is-error' : ''}`}>{t(TEXTS[stage])}</p>
          {problem && <p class="link__problem">{problem}</p>}
          <div class="row row--pills">
            {isOver(stage) && (
              <Card id="retry" className="pill" onPress={() => setRound((old) => old + 1)}>
                {t('Probar de nuevo')}
              </Card>
            )}
            {isOver(stage) && (
              <Card id="sign-in" className="pill" onPress={() => goTo({ name: 'sign-in', from })}>
                {t('Vincular desde la tele')}
              </Card>
            )}
            <Card id="cancel" className="pill" onPress={() => goTo(back)}>
              {t('Cancelar')}
            </Card>
          </div>
        </div>
        {showsCode && (
          <div class="link__code">
            <QrCode text={`${origin}/#${pin}`} />
            <p>{t('o abrí {url}', { url: origin.replace('http://', '') })}</p>
            <p class="label">{t('Código')}</p>
            <p class="link__pin">{pin}</p>
          </div>
        )}
      </div>
    </Screen>
  );
}
