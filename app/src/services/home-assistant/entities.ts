import type { EntityState } from './states';

/** The kinds of things that can be shown on the home. */
export const DOMAINS = [
  'light',
  'switch',
  'input_boolean',
  'fan',
  'climate',
  'cover',
  'lock',
  'camera',
  'sensor',
  'binary_sensor',
  'scene',
  'script',
  'button',
  'input_button',
] as const;
export type Domain = (typeof DOMAINS)[number];

/** What has an on and an off. */
const SWITCHABLE: Domain[] = ['light', 'switch', 'input_boolean', 'fan', 'climate'];
/** What is run, rather than turned on. */
const RUNNABLE: Domain[] = ['scene', 'script', 'button', 'input_button'];

export interface LightControls {
  dims: boolean;
  colors: boolean;
  whites: boolean;
  rgb: [number, number, number] | null;
}

export interface ClimateControls {
  current: number | null;
  target: number | null;
  min: number;
  max: number;
  step: number;
  modes: string[];
}

/** An entity with what it takes to show it and control it. */
export interface Entity {
  id: string;
  domain: Domain;
  name: string;
  /** As Home Assistant says it. */
  state: string;
  isMissing: boolean;
  isOn: boolean;
  unit: string;
  deviceClass: string;
  /** Where a camera's picture is, from the address of the house on. */
  picture: string;
  /** Percent of brightness, speed or opening. Null if it has none, or is off. */
  level: number | null;
  light: LightControls | null;
  climate: ClimateControls | null;
}

export function domainOf(id: string): string {
  return id.slice(0, id.indexOf('.'));
}

export function isSupported(id: string): boolean {
  return (DOMAINS as ReadonlyArray<string>).indexOf(domainOf(id)) >= 0;
}

/** What may tell that somebody rang. */
export function isDoorbell(id: string): boolean {
  return ['event', 'binary_sensor'].indexOf(domainOf(id)) >= 0;
}

export const isAlarm = (id: string) => domainOf(id) === 'alarm_control_panel';

export const isSwitchable = ({ domain }: Entity) => SWITCHABLE.indexOf(domain) >= 0;
export const isRunnable = ({ domain }: Entity) => RUNNABLE.indexOf(domain) >= 0;

const numberOr = <T>(value: unknown, other: T) => (typeof value === 'number' ? value : other);

function lightControls(attributes: EntityState['attributes']): LightControls {
  const modes = Array.isArray(attributes.supported_color_modes)
    ? (attributes.supported_color_modes as string[])
    : [];
  const has = (...names: string[]) => names.some((name) => modes.indexOf(name) >= 0);
  const { rgb_color: rgb } = attributes;
  return {
    dims: modes.some((mode) => mode !== 'onoff' && mode !== 'unknown'),
    colors: has('hs', 'rgb', 'rgbw', 'rgbww', 'xy'),
    whites: has('color_temp'),
    rgb: Array.isArray(rgb) && rgb.length === 3 ? (rgb as [number, number, number]) : null,
  };
}

function climateControls(attributes: EntityState['attributes']): ClimateControls {
  return {
    current: numberOr(attributes.current_temperature, null),
    target: numberOr(attributes.temperature, null),
    min: numberOr(attributes.min_temp, 16),
    max: numberOr(attributes.max_temp, 30),
    step: numberOr(attributes.target_temp_step, 1),
    modes: Array.isArray(attributes.hvac_modes) ? (attributes.hvac_modes as string[]) : [],
  };
}

function levelOf(domain: Domain, { state, attributes }: EntityState): number | null {
  if (domain === 'cover') return numberOr(attributes.current_position, null);
  if (state !== 'on') return null;
  if (domain === 'fan') return numberOr(attributes.percentage, null);
  const brightness = domain === 'light' ? numberOr(attributes.brightness, null) : null;
  return brightness === null ? null : Math.max(1, Math.round((brightness / 255) * 100));
}

/** What it would look like if Home Assistant no longer had it. */
const GONE: EntityState = { state: 'unavailable', attributes: {} };

export function entityFrom(id: string, known: EntityState | undefined): Entity {
  const entity = known || GONE;
  const { state, attributes } = entity;
  const domain = domainOf(id) as Domain;
  // A scene that nobody used yet is "unknown", and works all the same.
  const isMissing =
    state === 'unavailable' || (state === 'unknown' && RUNNABLE.indexOf(domain) < 0);
  const isOn =
    !isMissing &&
    (domain === 'climate'
      ? state !== 'off'
      : domain === 'lock'
        ? state !== 'locked'
        : domain === 'cover'
          ? state !== 'closed'
          : state === 'on');
  return {
    id,
    domain,
    name: String(attributes.friendly_name || id),
    state,
    isMissing,
    isOn,
    unit: String(attributes.unit_of_measurement || ''),
    deviceClass: String(attributes.device_class || ''),
    picture: domain === 'camera' ? String(attributes.entity_picture || '') : '',
    level: levelOf(domain, entity),
    light: domain === 'light' ? lightControls(attributes) : null,
    climate: domain === 'climate' ? climateControls(attributes) : null,
  };
}
