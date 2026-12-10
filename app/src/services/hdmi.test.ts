import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { VideoSource } from '../platform';
import { createAudio } from './audio';
import { createHdmi } from './hdmi';
import { createSettings } from './settings';

const rect = { left: 0, top: 0, width: 416, height: 234 };
const source = (number: number, hasSignal: boolean): VideoSource => ({
  id: `HDMI${number}`,
  type: 'HDMI',
  number,
  editName: '',
  hasSignal,
  reported: '',
});

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function setup(sources = [source(2, true), source(1, false)]) {
  const tv = { muted: false };
  let onVisibility: (visible: boolean) => void = () => {};
  const video = {
    listSources: vi.fn(async () => sources),
    showPreview: vi.fn(async () => true),
    showBehind: vi.fn(async () => true),
    openDirect: vi.fn(async () => {}),
    hide: vi.fn(async () => {}),
  };
  const lifecycle = {
    isVisible: () => true,
    onVisibilityChange: (listener: (visible: boolean) => void) => {
      onVisibility = listener;
      return () => {};
    },
    exit: () => {},
  };
  const audio = createAudio({
    isMuted: () => tv.muted,
    setMuted: (muted) => {
      tv.muted = muted;
    },
  });
  const settings = createSettings();
  const hdmi = createHdmi({ video, lifecycle }, audio, settings);
  hdmi.start();
  await hdmi.refresh();
  return { hdmi, video, tv, settings, setVisible: (visible: boolean) => onVisibility(visible) };
}

test('the live input is the focused one, then the last opened, then the first with signal', async () => {
  const { hdmi } = await setup([source(1, true), source(2, true), source(3, true)]);
  const live = () => hdmi.store.get().liveId;
  expect(live()).toBe('HDMI1');
  hdmi.setFocus('HDMI3');
  expect(live()).toBe('HDMI3');
  await hdmi.openOverlay('HDMI2');
  hdmi.setFocus(null);
  expect(live()).toBe('HDMI2');
});

test('nothing is live without signal or with the preview turned off', async () => {
  expect((await setup([source(1, false)])).hdmi.store.get().liveId).toBe(null);
  const { hdmi, settings } = await setup();
  settings.update('hdmi', { livePreview: false });
  expect(hdmi.store.get().liveId).toBe(null);
});

test('it is heard only after 300 ms of focus, and goes silent at once', async () => {
  const { hdmi, tv } = await setup();
  hdmi.attach('HDMI2', rect);
  expect(tv.muted).toBe(true);
  hdmi.setFocus('HDMI2');
  vi.advanceTimersByTime(299);
  expect(tv.muted).toBe(true);
  vi.advanceTimersByTime(1);
  expect(tv.muted).toBe(false);
  expect(hdmi.store.get().soundOn).toBe(true);
  hdmi.setFocus(null);
  expect(tv.muted).toBe(true);
  expect(hdmi.store.get().soundOn).toBe(false);
});

test('the sound can be always on, whatever has the focus', async () => {
  const { hdmi, tv, settings, setVisible } = await setup();
  hdmi.attach('HDMI2', rect);
  expect(tv.muted).toBe(true);
  settings.update('hdmi', { sound: 'always' });
  expect(tv.muted).toBe(false);
  hdmi.setFocus('HDMI2');
  hdmi.setFocus(null);
  expect(tv.muted).toBe(false);
  expect(hdmi.store.get().soundOn).toBe(true);
  setVisible(false);
  expect(hdmi.store.get().soundOn).toBe(false);
  setVisible(true);
  expect(tv.muted).toBe(false);
  settings.update('hdmi', { sound: 'focus' });
  expect(tv.muted).toBe(true);
});

test('the sound always on still respects a TV muted by the user', async () => {
  const { hdmi, tv, settings } = await setup();
  settings.update('hdmi', { sound: 'always' });
  tv.muted = true;
  vi.advanceTimersByTime(1000);
  hdmi.attach('HDMI2', rect);
  expect(tv.muted).toBe(true);
});

test('the next screen takes the picture over without a gap', async () => {
  const { hdmi, tv, video } = await setup();
  hdmi.attach('HDMI2', rect);
  hdmi.detach('HDMI2');
  expect(tv.muted).toBe(true);
  hdmi.attach('HDMI2', { ...rect, left: 9 });
  vi.advanceTimersByTime(1000);
  expect(video.hide).not.toHaveBeenCalled();
  expect(tv.muted).toBe(true);
});

test('an input opened full screen is not hidden by the card it leaves', async () => {
  const { hdmi, video } = await setup();
  hdmi.attach('HDMI2', rect);
  hdmi.detach('HDMI2');
  await hdmi.openOverlay('HDMI2');
  const hidden = video.hide.mock.calls.length;
  vi.advanceTimersByTime(1000);
  expect(video.hide).toHaveBeenCalledTimes(hidden);
});

test('what older versions saved about the sound is kept', () => {
  localStorage.setItem('sofadash:settings', JSON.stringify({ hdmi: { soundOnFocus: false } }));
  expect(createSettings().get().hdmi.sound).toBe('never');
  localStorage.setItem('sofadash:settings', JSON.stringify({ hdmi: { soundOnFocus: true } }));
  expect(createSettings().get().hdmi.sound).toBe('focus');
});

test('the sound can be turned off', async () => {
  const { hdmi, tv, settings } = await setup();
  settings.update('hdmi', { sound: 'never' });
  hdmi.attach('HDMI2', rect);
  hdmi.setFocus('HDMI2');
  vi.advanceTimersByTime(1000);
  expect(tv.muted).toBe(true);
});

test.each<[string, (t: Awaited<ReturnType<typeof setup>>) => unknown]>([
  ['the card goes away', (t) => t.hdmi.detach('HDMI2')],
  ['the app goes to the background', (t) => t.setVisible(false)],
  ['the input opens in the native viewer', (t) => t.hdmi.openDirect('HDMI2')],
])('the sound comes back when %s', async (_name, leave) => {
  const t = await setup();
  t.hdmi.attach('HDMI2', rect);
  t.hdmi.setFocus('HDMI2');
  await leave(t);
  vi.advanceTimersByTime(1000);
  expect(t.tv.muted).toBe(false);
  expect(t.video.hide).toHaveBeenCalled();
});

test('the preview comes back, silent, with the app', async () => {
  const { hdmi, tv, video, setVisible } = await setup();
  hdmi.attach('HDMI2', rect);
  setVisible(false);
  setVisible(true);
  expect(video.showPreview).toHaveBeenCalledTimes(2);
  expect(tv.muted).toBe(true);
});

test('a preview that fails does not leave the TV muted', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { hdmi, tv, video } = await setup();
  video.showPreview.mockRejectedValue(new Error('nope'));
  hdmi.attach('HDMI2', rect);
  await vi.advanceTimersByTimeAsync(0);
  expect(tv.muted).toBe(false);
});

test('a saved list is shown at once but not played until it is confirmed', async () => {
  await setup();
  const platform = {
    video: {
      listSources: async () => [source(2, true)],
      showPreview: vi.fn(async () => true),
      showBehind: async () => true,
      openDirect: async () => {},
      hide: async () => {},
    },
    lifecycle: { isVisible: () => true, onVisibilityChange: () => () => {}, exit: () => {} },
  };
  const audio = createAudio({ isMuted: () => false, setMuted: () => {} });
  const hdmi = createHdmi(platform, audio, createSettings());
  expect(hdmi.store.get().sources).toHaveLength(2);
  hdmi.attach('HDMI2', rect);
  expect(platform.video.showPreview).not.toHaveBeenCalled();
});

test('an input that loses its signal stops being live but is remembered', async () => {
  const { hdmi, video } = await setup();
  expect(hdmi.store.get().seen).toEqual(['HDMI2']);
  video.listSources.mockResolvedValue([source(1, false), source(2, false)]);
  await hdmi.refresh();
  expect(hdmi.store.get()).toMatchObject({ liveId: null, seen: ['HDMI2'] });
});

test('an input hidden from the home is never live', async () => {
  const { hdmi, settings } = await setup();
  settings.update('hdmi', { hidden: ['HDMI2'] });
  expect(hdmi.store.get().liveId).toBe(null);
});

test('steps aside for another sound, and comes back muted', async () => {
  const { hdmi, tv, video } = await setup();
  expect(hdmi.giveWay(1000)).toBe(false);
  hdmi.attach('HDMI2', rect);
  expect(tv.muted).toBe(true);
  expect(hdmi.giveWay(1000)).toBe(true);
  expect(tv.muted).toBe(false);
  expect(video.hide).toHaveBeenCalled();
  vi.advanceTimersByTime(1100);
  expect(tv.muted).toBe(true);
  // Unless somebody opened an app in the meantime.
  hdmi.giveWay(1000);
  hdmi.suspend();
  vi.advanceTimersByTime(5000);
  expect(tv.muted).toBe(false);
});
