import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { t } from '../i18n';
import { Screen } from '../navigation/Screen';
import { describe } from '../services/errors';
import type { Playback } from '../services/jellyfin';
import { clock, JELLYFIN_APP_ID, type MediaItem } from '../services/jellyfin/api';

const REPORT_EVERY_MS = 10000;
const SEEK_SECONDS = 10;
/** How long the title and the time stay after a key. */
const OVERLAY_MS = 4000;

/** Plays one thing from Jellyfin full screen. OK pauses, left and right jump 10 seconds. */
export function PlayerScreen({ item, from }: { item: MediaItem; from: 'home' | 'jellyfin' }) {
  const { jellyfin, hdmi, goTo, openApp } = useApp();
  const video = useRef<HTMLVideoElement>(null);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [streamIndex, setStreamIndex] = useState(0);
  const [problem, setProblem] = useState('');
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState({ now: item.resumeAt, total: 0 });
  const [showOverlay, setShowOverlay] = useState(true);
  const overlayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasStarted = useRef(false);

  const stream = playback ? playback.streams[streamIndex] : undefined;

  function poke(): void {
    setShowOverlay(true);
    if (overlayTimer.current) clearTimeout(overlayTimer.current);
    overlayTimer.current = setTimeout(() => setShowOverlay(false), OVERLAY_MS);
  }

  useEffect(() => {
    // The live picture of an HDMI input would play under this one.
    hdmi.suspend();
    let isCurrent = true;
    jellyfin.play(item).then(
      (started) => isCurrent && setPlayback(started),
      (error) => {
        console.error('Could not start playing', error);
        if (isCurrent) setProblem(describe(error));
      },
    );
    poke();
    return () => {
      isCurrent = false;
      if (overlayTimer.current) clearTimeout(overlayTimer.current);
      hdmi.resume();
    };
  }, []);

  // Keeps Jellyfin's "Continue watching" in step, and tells it when this ends.
  useEffect(() => {
    if (!playback || !stream) return;
    const report = (event: 'start' | 'progress' | 'stop') => {
      const node = video.current;
      if (node) playback.report(event, stream, node.currentTime, node.paused);
    };
    const timer = setInterval(() => hasStarted.current && report('progress'), REPORT_EVERY_MS);
    return () => {
      clearInterval(timer);
      if (hasStarted.current) report('stop');
      hasStarted.current = false;
    };
  }, [playback, stream]);

  function onError(): void {
    const next = streamIndex + 1;
    console.warn('Could not play', stream && stream.method, video.current && video.current.error);
    if (playback && next < playback.streams.length) setStreamIndex(next);
    else setProblem(t('La tele no puede reproducir este archivo.'));
  }

  function onPlaying(): void {
    setPaused(false);
    if (hasStarted.current || !playback || !stream || !video.current) return;
    hasStarted.current = true;
    playback.report('start', stream, video.current.currentTime, false);
  }

  function onArrow(direction: string): boolean {
    poke();
    const node = video.current;
    if (!node || (direction !== 'left' && direction !== 'right')) return true;
    const step = direction === 'left' ? -SEEK_SECONDS : SEEK_SECONDS;
    const end = node.duration || Infinity;
    node.currentTime = Math.max(0, Math.min(end - 1, node.currentTime + step));
    return true;
  }

  function toggle(): void {
    poke();
    const node = video.current;
    if (!node) return;
    if (node.paused) void node.play();
    else node.pause();
  }

  if (problem) {
    return (
      <Screen name="player-problem" startsOver>
        <div class="player player--problem">
          <h1 class="player__title">{item.title}</h1>
          <p class="settings__note">{problem}</p>
          <div class="inputs player__choices">
            <Card id="app" className="choice" onPress={() => openApp(JELLYFIN_APP_ID)}>
              {t('Abrir la app de Jellyfin')}
            </Card>
            <Card id="back" className="choice" onPress={() => goTo({ name: from })}>
              {t('Volver')}
            </Card>
          </div>
        </div>
      </Screen>
    );
  }

  const isOverlayShown = showOverlay || paused || !hasStarted.current;
  return (
    <Screen name="player" startsOver>
      <div class="player">
        {stream && (
          <video
            key={stream.url}
            ref={video}
            class="player__video"
            src={stream.url}
            autoPlay
            onLoadedMetadata={() => {
              const node = video.current;
              if (node && item.resumeAt > 0 && node.currentTime < 1)
                node.currentTime = item.resumeAt;
            }}
            onPlaying={onPlaying}
            onPause={() => setPaused(true)}
            onTimeUpdate={() => {
              const node = video.current;
              if (node) setTime({ now: node.currentTime, total: node.duration || 0 });
            }}
            onError={onError}
          />
        )}
        <Card id="video" className="player__keys" onPress={toggle} onArrow={onArrow}>
          <div class={`player__overlay${isOverlayShown ? ' is-shown' : ''}`}>
            <h1 class="player__title">{item.title}</h1>
            {item.detail && <p class="player__detail">{item.detail}</p>}
            <div class="player__bar">
              <span>{clock(time.now)}</span>
              <div class="player__progress">
                <div
                  class="player__done"
                  style={{ width: `${time.total ? (100 * time.now) / time.total : 0}%` }}
                />
              </div>
              <span>{time.total ? clock(time.total) : '…'}</span>
            </div>
            <p class="player__hint">
              {!hasStarted.current
                ? t('Cargando…')
                : t(
                    paused
                      ? 'En pausa. OK sigue.'
                      : 'OK pausa. Izquierda y derecha saltan 10 segundos.',
                  )}
            </p>
          </div>
        </Card>
      </div>
    </Screen>
  );
}
