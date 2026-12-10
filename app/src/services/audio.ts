import type { PlatformAdapter } from '../platform';
import { readJson, writeJson } from './storage';

const MUTED_BY_APP = 'muted-by-app';
/** How long the TV may take to report a mute change, which must not pass for the user's. */
const SETTLE_MS = 500;

export interface AudioService {
  /** Silences or un-silences the live preview, unless the user had the TV muted. */
  previewMuted(muted: boolean): void;
  /** Whether the TV is muted, and not by the user. */
  isSilencing(): boolean;
  /** Leaves the TV's mute as the user had it. */
  restore(): void;
}

/** The TV only has one global mute, so every change made here has to be undone (docs/hdmi.md). */
export function createAudio(
  platform: Pick<PlatformAdapter['audio'], 'isMuted' | 'setMuted'>,
): AudioService {
  let userMuted = false;
  /** The mute state this service last left the TV in. */
  let expected = false;
  let changedAt = -SETTLE_MS;
  let available = true;

  function set(muted: boolean): void {
    // Written first: if the app dies while silenced, the next start can undo it.
    writeJson(MUTED_BY_APP, muted && !userMuted);
    platform.setMuted(muted);
    expected = muted;
    changedAt = Date.now();
  }

  /** A state nobody here asked for means the user pressed mute on the remote. */
  function notice(): void {
    if (Date.now() - changedAt < SETTLE_MS) return;
    const actual = platform.isMuted();
    if (actual !== expected) userMuted = expected = actual;
  }

  function attempt(change: () => void): void {
    if (!available) return;
    try {
      change();
    } catch (error) {
      available = false;
      console.warn('TV mute is not available', error);
    }
  }

  attempt(() => {
    if (readJson(MUTED_BY_APP, false)) set(false);
    else userMuted = expected = platform.isMuted();
  });

  return {
    isSilencing: () => available && expected && !userMuted,
    previewMuted: (muted) =>
      attempt(() => {
        notice();
        if (!userMuted && muted !== expected) set(muted);
      }),
    restore: () =>
      attempt(() => {
        notice();
        if (expected !== userMuted) set(userMuted);
      }),
  };
}
