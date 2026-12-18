import { t } from '../../i18n';
import type { NewNotification } from '../notifications';
import type { Settings } from '../settings';
import type { EntityState } from './states';

/** What to show while it goes off. */
export const alarmNotification = ({ alarm }: Settings['notifications']): NewNotification => ({
  tag: 'alarm',
  title: t('Se disparó la alarma'),
  text: alarm ? alarm.name : '',
  seconds: null,
});

const TRIGGERED = 'triggered';

/** Whether the alarm went off or stopped. Null if nothing changed. */
export function alarmChange(
  before: EntityState | undefined,
  after: EntityState | undefined,
): 'started' | 'stopped' | null {
  const was = !!before && before.state === TRIGGERED;
  const is = !!after && after.state === TRIGGERED;
  // Losing sight of it does not mean that it is over.
  if (was === is || !after || (was && after.state === 'unavailable')) return null;
  return is ? 'started' : 'stopped';
}
