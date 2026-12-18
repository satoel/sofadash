function randomBytes(count: number): number[] {
  return Array.from(crypto.getRandomValues(new Uint8Array(count)));
}

/** Digits to type on the phone. */
export const randomPin = (digits = 4) =>
  randomBytes(digits)
    .map((value) => value % 10)
    .join('');

export const randomHex = (bytes: number) =>
  randomBytes(bytes)
    .map((value) => `0${value.toString(16)}`.slice(-2))
    .join('');
