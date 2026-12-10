import type { Entity } from './entities';

/**
 * Where to get what a camera sees right now, or null if it cannot be seen. Home Assistant gives
 * each camera an address with a key of its own, so the token does not travel in it.
 */
export function pictureUrl(
  houseUrl: string,
  { picture, isMissing }: Entity,
  width: number,
  now: number,
): string | null {
  if (!picture || isMissing) return null;
  // Already the picture: the made-up house has these.
  if (picture.indexOf('data:') === 0) return picture;
  const address = /^https?:\/\//.test(picture) ? picture : houseUrl + picture;
  const height = Math.round((width * 9) / 16);
  const mark = address.indexOf('?') < 0 ? '?' : '&';
  // The time, so that it is never one it already had.
  return `${address}${mark}width=${width}&height=${height}&time=${now}`;
}
