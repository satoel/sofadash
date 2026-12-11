import type { EntityState } from './states';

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
