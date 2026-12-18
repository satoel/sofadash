import { t, trail, type Text } from '../i18n';
import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Screen } from '../navigation/Screen';
import type { LinkResult } from '../platform/types';
import { parentOf } from '../routes';
import { messageOf } from '../services/errors';
import { PhoneCode, usePhoneLink } from './PhoneLink';
import { ScreenHeader } from './ScreenHeader';

type Stage = 'linking' | 'connecting' | 'expired' | 'no-service' | 'failed';
type Shown = Exclude<Stage, 'linking'> | 'starting' | 'waiting' | 'opened';

const TEXTS: Record<Shown, Text> = {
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

export function LinkScreen({ from }: { from: 'settings' | 'setup' }) {
  const { home, goTo } = useApp();
  const back = parentOf({ name: 'link', from })!;
  const [problem, setProblem] = useState('');
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>('linking');

  function fail(how: Stage, error?: unknown): void {
    setStage(how);
    setProblem(error ? messageOf(error) : '');
  }

  const link = usePhoneLink<LinkResult>({
    round,
    onFail: fail,
    async onResult(result, isCurrent) {
      setStage('connecting');
      try {
        await home.link(result);
      } catch (error) {
        console.error('Could not link Home Assistant', error);
        if (isCurrent()) fail('failed', error);
        return;
      }
      if (isCurrent()) goTo(back);
    },
  });

  const shown: Shown =
    stage !== 'linking' ? stage : !link.origin ? 'starting' : link.isOpened ? 'opened' : 'waiting';
  const showsCode = link.origin !== '' && stage === 'linking';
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
          <p class={`link__status${isOver(stage) ? ' is-error' : ''}`}>{t(TEXTS[shown])}</p>
          {problem && <p class="link__problem">{problem}</p>}
          <div class="row row--pills">
            {isOver(stage) && (
              <Card
                id="retry"
                className="pill"
                onPress={() => {
                  setStage('linking');
                  setProblem('');
                  setRound((old) => old + 1);
                }}
              >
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
        {showsCode && <PhoneCode link={link} />}
      </div>
    </Screen>
  );
}
