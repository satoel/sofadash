import { domainOf } from './entities';
import type { EntityState } from './states';

const isGone = ({ state }: EntityState) => state === 'unavailable' || state === 'unknown';

/** A button that is pressed, or an event, whose state is the time of the last one. */
export function didRing(
  id: string,
  before: EntityState | undefined,
  after: EntityState | undefined,
): boolean {
  // Coming back from being gone, it just says again how it was.
  if (!before || !after || isGone(after) || before.state === after.state) return false;
  if (domainOf(id) === 'event') return before.state !== 'unavailable';
  return after.state === 'on' && !isGone(before);
}
