/** Two notes, going up. Frequency in Hz, and when, in seconds. */
const NOTES = [
  [880, 0],
  [1318.5, 0.13],
] as const;
const NOTE_S = 0.6;
const LOUDNESS = 0.4;

let context: AudioContext | null = null;

/**
 * A short sound, made up on the spot. Not an audio file: to play one, the TV could take over
 * the player that is showing the HDMI input.
 */
export function ping(): void {
  if (typeof AudioContext === 'undefined') return;
  const audio = (context = context || new AudioContext());
  // It starts asleep if nobody has touched the remote yet.
  audio.resume().catch((error) => console.warn('Could not wake the sound up', error));
  for (const [hertz, delay] of NOTES) {
    const at = audio.currentTime + 0.03 + delay;
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(LOUDNESS, at + 0.015);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + NOTE_S);
    volume.connect(audio.destination);
    const note = audio.createOscillator();
    note.frequency.value = hertz;
    note.connect(volume);
    note.start(at);
    note.stop(at + NOTE_S);
  }
}
