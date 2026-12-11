import { expect, test } from 'vitest';
import { alarmChange } from './alarm';

const at = (state: string) => ({ state, attributes: {} });

test('tells when the alarm goes off and when it stops', () => {
  expect(alarmChange(at('armed_away'), at('triggered'))).toBe('started');
  expect(alarmChange(at('triggered'), at('disarmed'))).toBe('stopped');
  expect(alarmChange(at('triggered'), at('triggered'))).toBeNull();
  expect(alarmChange(at('triggered'), at('unavailable'))).toBeNull();
  expect(alarmChange(at('disarmed'), at('armed_away'))).toBeNull();
});
