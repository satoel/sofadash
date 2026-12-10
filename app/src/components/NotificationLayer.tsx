import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { t } from '../i18n';
import type { Entity } from '../services/home-assistant/entities';
import { POSITIONS, type ShownNotification, type Size } from '../services/notifications';
import { useStore } from '../services/store';
import { CameraPicture } from './CameraPicture';

/** How many fit one over the other, the newest with a picture. */
const MAX_STACKED: Record<Size, number> = { s: 3, m: 3, l: 2 };
const CAMERA_MS = 2000;

/** The notifications, over whatever is on the screen. */
export function NotificationLayer() {
  const { notifications } = useApp();
  const shown = useStore(notifications.store);
  const layer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const boxes = layer.current ? layer.current.querySelectorAll('.notice') : [];
    const rects = Array.prototype.map.call(boxes, (box: Element) => {
      const { left, top, width, height } = box.getBoundingClientRect();
      return { left, top, width, height };
    }) as ReturnType<typeof notifications.covered.get>;
    const { covered } = notifications;
    if (JSON.stringify(rects) !== JSON.stringify(covered.get())) covered.set(rects);
  }, [shown]);

  if (!shown.length) return null;
  return (
    <div ref={layer}>
      {POSITIONS.map((position) => {
        const here = shown.filter(({ look }) => look.position === position);
        if (!here.length) return null;
        const newest = here[here.length - 1]!;
        const stack = here.slice(-MAX_STACKED[newest.look.size]);
        // The newest is the one closest to the edge.
        if (position.indexOf('bottom') < 0) stack.reverse();
        return (
          <div key={position} class={`notices notices--${position}`}>
            {stack.map((one) => (
              <Notice key={one.key} notification={one} isNewest={one === newest} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

interface NoticeProps {
  notification: ShownNotification;
  /** The others have less room. */
  isNewest: boolean;
}

function Notice({ notification, isNewest }: NoticeProps) {
  const { home } = useApp();
  const { house, cameras } = useStore(home.store);
  const [isBroken, setIsBroken] = useState(false);
  const { title, text, image, cameraId, seconds, look } = notification;
  const all = (house ? house.tiles : []).reduce(
    (list, { entities }) => list.concat(entities),
    cameras as Entity[],
  );
  const camera = cameraId ? all.filter(({ id }) => id === cameraId)[0] : undefined;
  const hint = cameraId
    ? t('OK para verla en grande · Volver para cerrar')
    : seconds === null
      ? t('Volver para cerrar')
      : '';
  const isClear = look.transparency >= 30;
  return (
    <div
      class={`notice notice--${look.size}${isNewest ? '' : ' notice--old'}${isClear ? ' is-clear' : ''}`}
    >
      <div class="notice__back" style={{ opacity: 1 - look.transparency / 100 }} />
      {isNewest && camera && (
        <CameraPicture
          camera={camera}
          className="notice__picture"
          width={720}
          everyMs={CAMERA_MS}
        />
      )}
      {isNewest && !camera && image && !isBroken && (
        <div class="notice__picture">
          <img src={image} onError={() => setIsBroken(true)} />
        </div>
      )}
      <div class="notice__words">
        {title && <b class="notice__title">{title}</b>}
        {text && <p class="notice__text">{text}</p>}
        {isNewest && hint && <p class="notice__hint">{hint}</p>}
      </div>
    </div>
  );
}
