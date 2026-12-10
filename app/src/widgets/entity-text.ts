import { currentLanguage, t, type Text } from '../i18n';
import {
  type Domain,
  type Entity,
  isRunnable,
  isSwitchable,
} from '../services/home-assistant/entities';
import type { TileView } from '../services/home-assistant/tiles';

const ON_OFF: Record<string, Text> = { on: 'Encendido', off: 'Apagado' };

const STATES: Partial<Record<Domain, Record<string, Text>>> = {
  light: { on: 'Encendida', off: 'Apagada' },
  switch: ON_OFF,
  input_boolean: ON_OFF,
  fan: ON_OFF,
  climate: {
    off: 'Apagado',
    cool: 'Frío',
    heat: 'Calor',
    heat_cool: 'Automático',
    auto: 'Automático',
    dry: 'Seco',
    fan_only: 'Ventilación',
  },
  cover: { open: 'Abierto', closed: 'Cerrado', opening: 'Abriendo…', closing: 'Cerrando…' },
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

const MOTION = ['motion', 'occupancy', 'presence'];
const OPENINGS = ['door', 'window', 'opening', 'garage_door'];

const COMMA_LANGUAGES = ['es', 'de', 'ru'];

/** At most one decimal, and with a comma where that is the custom. */
export function numberText(value: number): string {
  const text = String(Math.round(value * 10) / 10);
  return COMMA_LANGUAGES.indexOf(currentLanguage()) >= 0 ? text.replace('.', ',') : text;
}

export function modeText(mode: string): string {
  const known = STATES.climate![mode];
  return known ? t(known) : mode;
}

function sensorText({ state, unit }: Entity): string {
  const isNumber = /^-?\d+(\.\d+)?$/.test(state);
  const value = isNumber ? numberText(Number(state)) : state;
  if (!unit) return value;
  // 23° and 48% go together; 120 W does not.
  return /^[°%]/.test(unit) ? value + unit : `${value} ${unit}`;
}

function binaryText({ deviceClass, isOn }: Entity): string {
  if (MOTION.indexOf(deviceClass) >= 0) return t(isOn ? 'Movimiento' : 'Sin movimiento');
  if (OPENINGS.indexOf(deviceClass) >= 0) return t(isOn ? 'Abierto' : 'Cerrado');
  return t(isOn ? 'Activo' : 'Inactivo');
}

export function entityText(entity: Entity): string {
  const { domain, state, level, climate } = entity;
  if (entity.isMissing) return t('No disponible');
  if (isRunnable(entity)) return t('OK para activar');
  if (domain === 'sensor') return sensorText(entity);
  if (domain === 'binary_sensor') return binaryText(entity);

  const words = STATES[domain];
  const text = words && words[state] ? t(words[state]!) : state;
  if (climate) {
    const { target } = climate;
    return entity.isOn && target !== null ? `${text} · ${numberText(target)}°` : text;
  }
  if (level === null || state === 'off' || state === 'closed') return text;
  return `${text} · ${level}%`;
}

/** A tile in a few words: of the things that turn on, how many are; of the rest, each one. */
export function tileText({ entities }: TileView): string {
  if (!entities.length) return '';
  if (entities.length === 1) return entityText(entities[0]!);
  const switchable = entities.filter((entity) => isSwitchable(entity) && !entity.isMissing);
  const on = switchable.filter(({ isOn }) => isOn).length;
  const total = switchable.length;
  const summary =
    total === 0
      ? []
      : [
          on === 0
            ? t('Todo apagado')
            : on === total
              ? t('Todo encendido')
              : t('{n} de {total} encendidos', { n: on, total }),
        ];
  const readings = entities
    .filter((entity) => !isSwitchable(entity) && !isRunnable(entity))
    .map(entityText);
  return summary.concat(readings).join(' · ') || t('OK para activar');
}
