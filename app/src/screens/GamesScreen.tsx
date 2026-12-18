import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { t, trail, type Text } from '../i18n';
import { Screen } from '../navigation/Screen';
import { useReveal } from '../navigation/useReveal';
import { NoMoonlightError, type PcStatus } from '../services/moonlight';
import type { GameApp } from '../services/settings';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

const STATUS: Record<PcStatus, Text> = {
  off: 'Apagado',
  checking: 'Buscando la PC…',
  on: 'PC prendida',
  asleep: 'PC apagada',
  waking: 'Prendiendo la PC…',
};

/** The PC's games, to open in Moonlight; and a way to turn the PC on first. */
export function GamesScreen() {
  const { moonlight, settings, hdmi } = useApp();
  const { status, covers } = useStore(moonlight.store);
  const { apps, wake, hostName, host } = useStore(settings).moonlight;
  const [problem, setProblem] = useState<Text | null>(null);
  const { viewport, reveal, style } = useReveal('y', 24);

  useEffect(() => moonlight.watch(), []);

  function open(game: GameApp | null): void {
    if (status === 'asleep' && wake) {
      moonlight.wake();
      return setProblem('La PC se está prendiendo. Elegí el juego cuando diga que está prendida.');
    }
    setProblem(null);
    hdmi.suspend();
    moonlight.launch(game).catch((error) => {
      hdmi.resume();
      console.error('Could not open Moonlight', error);
      setProblem(
        error instanceof NoMoonlightError
          ? 'Moonlight no está instalada en esta tele.'
          : 'No se pudo abrir Moonlight.',
      );
    });
  }

  const canWake = !!wake && status !== 'on' && status !== 'waking';
  return (
    <Screen name="games" fallback="pc">
      <ScreenHeader path={trail('Inicio')} title={t('Juegos de {pc}', { pc: hostName || host })} />
      <p class={`games__status games__status--${status}`}>
        <Icon name="gamepad" size={32} />
        {t(STATUS[status])}
        {problem && <span class="games__problem">{t(problem)}</span>}
      </p>
      <div class="games" ref={viewport}>
        <div class="games__grid" style={style}>
          {canWake && (
            <Card
              id="wake"
              className="game game--action"
              onPress={() => moonlight.wake()}
              onFocus={reveal}
            >
              <Icon name="plug" size={64} />
              <b class="game__name">{t('Prender la PC')}</b>
            </Card>
          )}
          <Card id="pc" className="game game--action" onPress={() => open(null)} onFocus={reveal}>
            <Icon name="apps" size={64} />
            <b class="game__name">{t('Todo en Moonlight')}</b>
          </Card>
          {apps.map((game) => {
            const cover = covers[game.name];
            return (
              <Card
                key={game.name}
                id={`game:${game.name}`}
                className="game"
                onPress={() => open(game)}
                onFocus={reveal}
              >
                {cover ? (
                  <img class="game__cover" src={cover} alt="" />
                ) : (
                  <Icon name="gamepad" size={64} />
                )}
                <b class="game__name">{game.name}</b>
              </Card>
            );
          })}
        </div>
      </div>
    </Screen>
  );
}
