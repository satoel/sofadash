import { t, type Text } from '../i18n';
import type { EntityKind, HouseEntity } from '../services/home-assistant/house';

const STATES: Record<EntityKind, Record<string, Text>> = {
  light: { on: 'Encendida', off: 'Apagada' },
  climate: {
    off: 'Apagado',
    cool: 'Frío',
    heat: 'Calor',
    heat_cool: 'Automático',
    auto: 'Automático',
    dry: 'Seco',
    fan_only: 'Ventilación',
  },
  lock: {
    locked: 'Cerrada',
    unlocked: 'Abierta',
    open: 'Abierta',
    locking: 'Cerrando…',
    unlocking: 'Abriendo…',
    opening: 'Abriendo…',
    jammed: 'Trabada',
  },
  camera: { idle: 'En espera', recording: 'Grabando', streaming: 'En vivo' },
};

export function entityText({ kind, state, level }: HouseEntity): string {
  if (state === 'unavailable' || state === 'unknown') return t('No disponible');
  const known = STATES[kind][state];
  const text = known ? t(known) : state;
  if (level === null || state === 'off') return text;
  return `${text} · ${level}${kind === 'climate' ? '°' : '%'}`;
}
