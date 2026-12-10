import type { PlatformAdapter } from '../../platform';
import type { HdmiService } from '../hdmi';
import type { NotificationSound } from '.';
import { ping } from './ping';

/** How long it lasts, with some time for the TV to unmute. */
const HEARD_MS = 1300;
const UNMUTE_MS = 200;

/** The preview of an input keeps the whole TV muted, so it has to step aside for a moment. */
export function createSound(
  audio: PlatformAdapter['audio'],
  hdmi: HdmiService,
): (sound: NotificationSound) => void {
  function play(sound: NotificationSound): void {
    try {
      if (sound === 'tv') audio.beep();
      else ping();
    } catch (error) {
      console.warn('Could not play the sound', error);
    }
  }
  return (sound) => {
    if (sound === 'none') return;
    if (hdmi.giveWay(HEARD_MS)) setTimeout(() => play(sound), UNMUTE_MS);
    else play(sound);
  };
}
