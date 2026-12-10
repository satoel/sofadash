import type { VideoSource } from '../platform';

export const NAME_SHORTCUTS = [
  'PlayStation',
  'Xbox',
  'Nintendo Switch',
  'PC',
  'Chromecast',
  'Apple TV',
];

/** Names TVs use when they do not know what is connected. */
const GENERIC =
  /^(?:(?:hdmi|input|source|entrada|fuente)(?: hdmi)?(?: \d+)?|(?:unknown|unrecognized)(?: device)?|(?:dispositivo )?desconocido|sin dispositivo|no device|not connected|no conectado|disconnected)$/i;

export function portName({ type, number }: VideoSource): string {
  return `${type} ${number}`;
}

/** The user's name, else the one the TV detected, else the port. */
export function sourceName(source: VideoSource, names: Readonly<Record<string, string>>): string {
  const detected = source.editName.replace(/[\s_.-]+/g, ' ').trim();
  const usable = detected && !GENERIC.test(detected) ? source.editName.trim() : '';
  return names[source.id] || usable || portName(source);
}
