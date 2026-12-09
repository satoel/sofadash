import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createAudio } from './audio';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function fakeTv(muted = false) {
  const tv = {
    muted,
    isMuted: () => tv.muted,
    setMuted: vi.fn((value: boolean) => {
      tv.muted = value;
    }),
  };
  return tv;
}

test('silences the preview and gives the sound back', () => {
  const tv = fakeTv();
  const audio = createAudio(tv);
  audio.previewMuted(true);
  expect(tv.muted).toBe(true);
  audio.previewMuted(false);
  expect(tv.muted).toBe(false);
  audio.previewMuted(true);
  audio.restore();
  expect(tv.muted).toBe(false);
});

test('never unmutes a TV the user had muted', () => {
  const tv = fakeTv(true);
  const audio = createAudio(tv);
  audio.previewMuted(true);
  audio.previewMuted(false);
  audio.restore();
  expect(tv.muted).toBe(true);
  expect(tv.setMuted).not.toHaveBeenCalled();
});

test('respects a mute pressed on the remote while the preview is heard', () => {
  const tv = fakeTv();
  const audio = createAudio(tv);
  audio.previewMuted(true);
  audio.previewMuted(false);
  vi.advanceTimersByTime(1000);
  tv.muted = true;
  audio.previewMuted(true);
  audio.previewMuted(false);
  audio.restore();
  expect(tv.muted).toBe(true);
});

test('undoes the mute left behind by a crash', () => {
  const tv = fakeTv();
  createAudio(tv).previewMuted(true);
  const afterCrash = createAudio(tv);
  expect(tv.muted).toBe(false);
  afterCrash.restore();
  expect(tv.muted).toBe(false);
});

test('does nothing on a TV without mute control', () => {
  const broken = () => {
    throw new Error('missing');
  };
  const audio = createAudio({ isMuted: broken, setMuted: broken });
  expect(() => audio.previewMuted(true)).not.toThrow();
  expect(() => audio.restore()).not.toThrow();
});

test('a TV that is slow to report its mute does not end up muted', () => {
  const tv = fakeTv();
  const audio = createAudio(tv);
  const isMuted = vi.spyOn(tv, 'isMuted').mockReturnValue(false);
  audio.previewMuted(true);
  audio.previewMuted(true);
  isMuted.mockRestore();
  audio.restore();
  expect(tv.muted).toBe(false);
});
