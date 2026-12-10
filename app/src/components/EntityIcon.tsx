import type { Domain, Entity } from '../services/home-assistant/entities';
import type { TileView } from '../services/home-assistant/tiles';
import { Icon, type IconName } from './Icon';

const ICONS: Record<Domain, IconName> = {
  light: 'bulb',
  switch: 'plug',
  input_boolean: 'plug',
  fan: 'fan',
  climate: 'snow',
  cover: 'blinds',
  lock: 'lock',
  camera: 'camera',
  sensor: 'gauge',
  binary_sensor: 'sensor',
  scene: 'play',
  script: 'play',
  button: 'play',
  input_button: 'play',
};

const SENSOR_ICONS: Record<string, IconName> = {
  temperature: 'thermometer',
  humidity: 'drop',
  door: 'door',
  window: 'door',
  opening: 'door',
  garage_door: 'door',
};

export function iconOf({ domain, deviceClass }: Entity): IconName {
  return SENSOR_ICONS[deviceClass] || ICONS[domain];
}

/** Lit in the color of the light, if it has one. */
export function TileIcon({ tile, size }: { tile: TileView; size: number }) {
  const first = tile.entities[0];
  if (!first) return null;
  const lit = tile.entities.filter(({ isOn, light }) => isOn && light && light.rgb)[0];
  const color = lit && `rgb(${lit.light!.rgb!.join()})`;
  return (
    <span class="tile-icon" style={color ? { color } : undefined}>
      <Icon name={iconOf(first)} size={size} />
    </span>
  );
}
