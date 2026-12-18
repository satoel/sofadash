import { currentLanguage, t, tName, trail, type Text } from '../i18n';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { QrCode } from '../components/QrCode';
import { Screen } from '../navigation/Screen';
import type { ThemeLinkResult } from '../platform/types';
import { parentOf } from '../routes';
import { fetchTheme, newerTag, ThemeError, type InstalledTheme } from '../themes/install';
import { findInstalled, saveTheme } from '../themes/installed';
import { describeSource, parseSource, type ThemeSource } from '../themes/source';
import { FormScreen } from './FormScreen';
import { ScreenHeader } from './ScreenHeader';

const POLL_MS = 1500;
/** Validator messages are long: a few are enough to know what to fix. */
const MAX_PROBLEMS = 6;

type Reason = ThemeError['reason'] | 'address' | 'no-room' | 'expired' | 'no-service';

type Step =
  | { kind: 'phone' }
  | { kind: 'typing' }
  | { kind: 'checking' }
  | { kind: 'current' }
  | { kind: 'newer'; entry: InstalledTheme; tag: string }
  | { kind: 'installing'; what: string }
  | { kind: 'done'; entry: InstalledTheme }
  | { kind: 'failed'; reason: Reason; problems: string[]; detail: string };

const REASONS: Record<Reason, Text> = {
  address: 'Esa dirección no parece un tema. Probá con usuario/repo@versión o un enlace a un .zip.',
  unreachable: 'No se pudo llegar al tema. Revisá que la tele tenga internet.',
  'not-found': 'No hay un tema en esa dirección.',
  'no-tags':
    'El repo no tiene versiones publicadas. Agregá @ y la versión, o el nombre de una rama.',
  'too-big': 'El tema pesa más de 2 MB.',
  invalid: 'El tema tiene errores y no se instaló:',
  api: 'El tema es para otra versión de Sofadash (pide {range}).',
  'no-room': 'No queda lugar en la tele para otro tema. Quitá alguno y probá de nuevo.',
  expired: 'El código venció.',
  'no-service': 'La tele no pudo mostrar el código.',
};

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

function failure(error: unknown): Step {
  if (error instanceof ThemeError) {
    return { kind: 'failed', reason: error.reason, problems: error.problems, detail: error.detail };
  }
  console.error('Could not install a theme', error);
  const detail = error instanceof Error ? error.message : String(error);
  return { kind: 'failed', reason: 'unreachable', problems: [], detail };
}

/** Installs a theme from GitHub, a .zip or a folder, typed on the phone or on the TV. */
export function ThemeInstallScreen({ update }: { update?: string }) {
  const { settings, goTo } = useApp();
  const back = parentOf({ name: 'theme-install', update })!;
  const [step, setStep] = useState<Step>(update ? { kind: 'checking' } : { kind: 'phone' });
  const [round, setRound] = useState(0);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const show = (next: Step) => {
    if (alive.current) setStep(next);
  };

  async function install(source: ThemeSource): Promise<void> {
    show({ kind: 'installing', what: describeSource(source) });
    try {
      const entry = await fetchTheme(source);
      if (!saveTheme(entry))
        return show({ kind: 'failed', reason: 'no-room', problems: [], detail: '' });
      show({ kind: 'done', entry });
    } catch (error) {
      show(failure(error));
    }
  }

  function installTyped(text: string): void {
    const source = parseSource(text);
    if (!source) return show({ kind: 'failed', reason: 'address', problems: [], detail: text });
    void install(source);
  }

  // Only when asked: Sofadash does not look for updates on its own.
  useEffect(() => {
    if (!update || step.kind !== 'checking') return;
    const entry = findInstalled(update);
    if (!entry) return goTo(back);
    newerTag(entry)
      .then((tag) => show(tag ? { kind: 'newer', entry, tag } : { kind: 'current' }))
      .catch((error) => show(failure(error)));
  }, [update, step.kind]);

  const startOver = () => {
    setRound((old) => old + 1);
    setStep(update ? { kind: 'checking' } : { kind: 'phone' });
  };

  if (step.kind === 'typing') {
    return (
      <FormScreen
        name="theme-install"
        path={trail('Inicio', 'Ajustes', 'Apariencia y temas')}
        fields={[
          {
            id: 'source',
            title: 'Dirección del tema',
            placeholder: 'usuario/repo@1.0.0',
            hint: 'Un repo de GitHub, o un enlace a un .zip o a una carpeta.',
          },
        ]}
        check={(_, value) => (parseSource(value) ? null : t(REASONS.address))}
        onSubmit={async ({ source = '' }) => {
          installTyped(source);
          return null;
        }}
      />
    );
  }

  const isOver = step.kind === 'failed' || step.kind === 'done' || step.kind === 'current';
  return (
    <Screen name="theme-install" startsOver>
      <ScreenHeader
        path={trail('Inicio', 'Ajustes', 'Apariencia y temas')}
        title={t(update ? 'Buscar una versión nueva' : 'Instalar tema')}
      />
      <div class="link">
        <div class="link__steps">
          {step.kind === 'phone' && (
            <>
              <p class="link__intro">
                {t('Pasale a la tele la dirección de un tema de la comunidad.')}
              </p>
              <ol>
                <li>{t('Escaneá el código, con el celular en el mismo Wi-Fi.')}</li>
                <li>{t('Pegá el repo de GitHub o el enlace al tema.')}</li>
                <li>{t('La tele lo revisa antes de instalarlo.')}</li>
              </ol>
            </>
          )}
          <StepText step={step} />
          <div class="row row--pills">
            {step.kind === 'newer' && (
              <Card
                id="update"
                className="pill"
                onPress={() => void install({ ...step.entry.source, ref: step.tag } as ThemeSource)}
              >
                {t('Actualizar a {version}', { version: step.tag })}
              </Card>
            )}
            {step.kind === 'done' && (
              <Card
                id="use"
                className="pill"
                onPress={() => {
                  settings.update('theme', { id: step.entry.theme.manifest.id });
                  goTo(back);
                }}
              >
                {t('Usar ahora')}
              </Card>
            )}
            {step.kind === 'failed' && (
              <Card id="retry" className="pill" onPress={startOver}>
                {t('Probar de nuevo')}
              </Card>
            )}
            {!update && (step.kind === 'phone' || step.kind === 'failed') && (
              <Card id="type" className="pill" onPress={() => setStep({ kind: 'typing' })}>
                {t('Escribir en la tele')}
              </Card>
            )}
            <Card id="cancel" className="pill" onPress={() => goTo(back)}>
              {t(isOver ? 'Volver' : 'Cancelar')}
            </Card>
          </div>
        </div>
        {step.kind === 'phone' && (
          <PhoneCode
            key={round}
            onSource={installTyped}
            onFail={(reason, detail) => show({ kind: 'failed', reason, problems: [], detail })}
          />
        )}
      </div>
    </Screen>
  );
}

function StepText({ step }: { step: Step }) {
  switch (step.kind) {
    case 'phone':
    case 'typing':
      return null;
    case 'checking':
      return <p class="link__status">{t('Buscando versiones en GitHub…')}</p>;
    case 'current':
      return <p class="link__status">{t('Ya tenés la última versión.')}</p>;
    case 'newer':
      return (
        <p class="link__status">{t('Hay una versión nueva: {version}.', { version: step.tag })}</p>
      );
    case 'installing':
      return <p class="link__status">{t('Instalando {source}…', { source: step.what })}</p>;
    case 'done': {
      const { name, version, author } = step.entry.theme.manifest;
      return (
        <p class="link__status">
          {t('Listo: {name} {version}, de {author}.', { name: tName(name), version, author })}
        </p>
      );
    }
    case 'failed':
      return (
        <>
          <p class="link__status is-error">{t(REASONS[step.reason], { range: step.detail })}</p>
          {step.problems.length > 0 && (
            <ul class="theme-install__problems">
              {step.problems.slice(0, MAX_PROBLEMS).map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
          {step.reason !== 'api' && step.detail && <p class="link__problem">{step.detail}</p>}
        </>
      );
  }
}

/** The QR code that opens the phone page, until the phone hands over an address. */
function PhoneCode(props: {
  onSource(text: string): void;
  onFail(reason: 'expired' | 'no-service', detail: string): void;
}) {
  const { linker } = useApp();
  const [pin] = useState(newPin);
  const [origin, setOrigin] = useState('');
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const secret = newSecret();

    function fail(reason: 'expired' | 'no-service', error: unknown): void {
      console.error('Could not get a theme from the phone', error);
      if (current) props.onFail(reason, error instanceof Error ? error.message : String(error));
    }

    async function poll(): Promise<void> {
      const { status, result } = await linker.poll<ThemeLinkResult>(secret);
      if (!current) return;
      if (status === 'gone') return props.onFail('expired', '');
      if (status === 'done' && result) return props.onSource(result.theme);
      setOpened(status === 'opened');
      timer = setTimeout(pollAgain, POLL_MS);
    }
    const pollAgain = () => void poll().catch((error) => fail('expired', error));

    linker
      .start(pin, secret, currentLanguage(), 'theme')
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
  }, []);

  return (
    <div class="link__code">
      <p class="link__status">{t(opened ? 'Seguí en el celular…' : 'Esperando el celular…')}</p>
      {origin && <QrCode text={`${origin}/#${pin}`} />}
      {origin && <p>{t('o abrí {url}', { url: origin.replace('http://', '') })}</p>}
      <p class="label">{t('Código')}</p>
      <p class="link__pin">{pin}</p>
    </div>
  );
}
