import type { Text } from '../i18n';
import type { PcStatus } from '../services/moonlight';

/** How the games screen and Settings say where the PC is. */
export const PC_STATUS: Record<PcStatus, Text> = {
  off: 'Apagado',
  checking: 'Buscando la PC…',
  on: 'PC prendida',
  asleep: 'PC apagada',
  waking: 'Prendiendo la PC…',
};
