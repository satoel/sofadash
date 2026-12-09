export type KeyGesture = 'press' | 'hold' | null;

/**
 * Tells a press from a hold using the repeated keydowns a remote sends while a key is down.
 * Repeats do not depend on KeyboardEvent.repeat, which is not verified on the TV.
 */
export function createHoldDetector(holdMs = 800, maxGapMs = 700) {
  let key: string | null = null;
  let startedAt = 0;
  let lastAt = 0;
  let held = false;

  return {
    down(nextKey: string, now: number): KeyGesture {
      const isRepeat = nextKey === key && now - lastAt <= maxGapMs;
      lastAt = now;
      if (!isRepeat) {
        key = nextKey;
        startedAt = now;
        held = false;
        return 'press';
      }
      if (held || now - startedAt < holdMs) return null;
      held = true;
      return 'hold';
    },
    up() {
      key = null;
    },
  };
}
