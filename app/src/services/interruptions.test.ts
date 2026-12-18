import { beforeEach, expect, test, vi } from 'vitest';
import type { LookoutAnswer, LookoutRequest } from '../platform';
import { createInterruptions } from './interruptions';
import { createSettings } from './settings';

const credentials = { url: 'http://ha.local:8123', token: 'secret' };

function setup(answer: LookoutAnswer = { alert: null, sourceId: null }) {
  const settings = createSettings();
  settings.update('notifications', {
    enabled: true,
    doorbell: { id: 'binary_sensor.timbre', name: 'Puerta' },
    doorbellCamera: { id: 'camera.puerta', name: 'Puerta' },
  });
  const watched: LookoutRequest[] = [];
  const lookout = {
    watch: vi.fn(async (request: LookoutRequest) => void watched.push(request)),
    take: vi.fn(async () => answer),
  };
  const home = { credentials: vi.fn(() => credentials) };
  return {
    settings,
    lookout,
    home,
    watched,
    interruptions: createInterruptions(lookout, home, settings),
  };
}

beforeEach(() => localStorage.clear());

test('asks the service to watch the doorbell, the alarm and urgent notifications', async () => {
  const { interruptions, watched } = setup();
  await interruptions.arm('HDMI2');
  expect(watched).toEqual([
    {
      ...credentials,
      sourceId: 'HDMI2',
      doorbell: 'binary_sensor.timbre',
      alarm: '',
      event: 'sofadash_notify',
    },
  ]);
});

test('does not watch when turned off, without notifications or without Home Assistant', async () => {
  const off = setup();
  off.settings.update('hdmi', { directAlerts: false });
  await off.interruptions.arm('HDMI1');
  const quiet = setup();
  quiet.settings.update('notifications', { enabled: false });
  await quiet.interruptions.arm('HDMI1');
  const alone = setup();
  alone.home.credentials.mockReturnValue(null as never);
  await alone.interruptions.arm('HDMI1');
  expect([off, quiet, alone].map(({ lookout }) => lookout.watch.mock.calls.length)).toEqual([
    0, 0, 0,
  ]);
});

test('does not keep the input waiting when the service is slow', async () => {
  vi.useFakeTimers();
  const { interruptions, lookout } = setup();
  lookout.watch.mockReturnValue(new Promise(() => undefined));
  const armed = interruptions.arm('HDMI1');
  await vi.advanceTimersByTimeAsync(2500);
  await expect(armed).resolves.toBeUndefined();
  vi.useRealTimers();
});

test('brings back the doorbell once, with its camera, and knows its echo', async () => {
  const { interruptions, lookout } = setup({ alert: { kind: 'doorbell' }, sourceId: 'HDMI2' });
  expect(await interruptions.collect()).toBeNull();
  await interruptions.arm('HDMI2');
  const back = await interruptions.collect();
  expect(back?.sourceId).toBe('HDMI2');
  expect(back?.notification).toMatchObject({ tag: 'doorbell', cameraId: 'camera.puerta' });
  expect(interruptions.isEcho('doorbell')).toBe(true);
  expect(interruptions.isEcho('alarm')).toBe(false);
  expect(await interruptions.collect()).toBeNull();
  expect(lookout.take).toHaveBeenCalledTimes(1);
});

test('turns an urgent event into its notification', async () => {
  const { interruptions } = setup({
    alert: { kind: 'event', data: { title: 'Lavarropas', message: 'Terminó', priority: 'high' } },
    sourceId: 'HDMI1',
  });
  await interruptions.arm('HDMI1');
  expect((await interruptions.collect())?.notification).toMatchObject({ title: 'Lavarropas' });
});

test('finds nothing when the service is not running', async () => {
  const { interruptions, lookout } = setup();
  lookout.take.mockRejectedValue(new Error('gone'));
  await interruptions.arm('HDMI1');
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  expect(await interruptions.collect()).toBeNull();
});

test('a service that fails after the input is open is only logged', async () => {
  vi.useFakeTimers();
  const { interruptions, lookout } = setup();
  let fail: (error: Error) => void = () => {};
  lookout.watch.mockReturnValue(new Promise<undefined>((_resolve, reject) => (fail = reject)));
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const armed = interruptions.arm('HDMI2');
  await vi.advanceTimersByTimeAsync(5000);
  await armed;
  fail(new Error('no service'));
  await vi.advanceTimersByTimeAsync(0);
  expect(error).toHaveBeenCalledWith('The TV will not watch the house', expect.any(Error));
  error.mockRestore();
  vi.useRealTimers();
});
