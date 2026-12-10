import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { t } from '../i18n';
import { pictureUrl } from '../services/home-assistant/camera';
import type { Entity } from '../services/home-assistant/entities';
import { useStore } from '../services/store';
import { Icon } from './Icon';

const RETRY_MS = 5000;
/** Some cameras take their time, and some never answer. */
const TIMEOUT_MS = 15000;

interface CameraPictureProps {
  camera: Entity;
  className: string;
  /** In pixels, to ask for no more than what is shown. */
  width: number;
  /** How long to wait from one picture to the next. */
  everyMs: number;
}

/**
 * What a camera sees, a still picture at a time. Not video: the TV can only play one, and that
 * is the HDMI input.
 */
export function CameraPicture({ camera, className, width, everyMs }: CameraPictureProps) {
  const { settings } = useApp();
  const { url } = useStore(settings).homeAssistant;
  const frame = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'shown' | 'failed'>('loading');
  // Its key changes every few minutes: always the last one.
  const latest = useRef(camera);
  latest.current = camera;

  useEffect(() => {
    let isOver = false;
    let shown: HTMLImageElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function load(): void {
      if (isOver) return;
      const source = pictureUrl(url, latest.current, width, Date.now());
      if (!source) {
        setStatus('failed');
        timer = setTimeout(load, RETRY_MS);
        return;
      }
      if (document.hidden) {
        timer = setTimeout(load, everyMs);
        return;
      }
      const next = new Image();
      let isSettled = false;
      const settle = (isFine: boolean) => {
        if (isSettled || isOver) return;
        isSettled = true;
        clearTimeout(timer);
        if (isFine) {
          // The old one stays until the new one is ready: no flicker.
          if (shown) shown.remove();
          frame.current!.appendChild(next);
          shown = next;
          setStatus('shown');
        } else if (!shown) {
          setStatus('failed');
        }
        timer = setTimeout(load, isFine ? everyMs : RETRY_MS);
      };
      next.onload = () => settle(true);
      next.onerror = () => settle(false);
      timer = setTimeout(() => settle(false), TIMEOUT_MS);
      next.className = 'camera__image';
      next.src = source;
    }

    load();
    return () => {
      isOver = true;
      clearTimeout(timer);
      if (shown) shown.remove();
    };
  }, [camera.id, url, width, everyMs]);

  return (
    <div class={`camera ${className}`} ref={frame}>
      {status !== 'shown' && (
        <span class="camera__status">
          <Icon name="camera" size={32} />
          <span class="camera__text">
            {t(status === 'loading' ? 'Cargando…' : 'No disponible')}
          </span>
        </span>
      )}
    </div>
  );
}
