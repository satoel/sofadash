import { APP_SLUG } from '../../brand';
import type { NewNotification } from '.';

/** What an automation of Home Assistant fires to show something here. */
export const EVENT_TYPE = `${APP_SLUG}_notify`;

const MAX_LETTERS = 400;
const MAX_SECONDS = 3600;

const words = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number'
    ? String(value).trim().slice(0, MAX_LETTERS)
    : '';

/** Null if there is nothing in it to show. It comes from outside: nothing in it is trusted. */
export function notificationFrom(data: unknown, houseUrl: string): NewNotification | null {
  if (!data || typeof data !== 'object') return null;
  const { title, message, image, duration, tag } = data as Record<string, unknown>;
  const picture = words(image);
  const cameraId = /^camera\.\w+$/.test(picture) ? picture : '';
  const isAddress = /^https?:\/\//.test(picture);
  const isPath = /^\/[^/]/.test(picture);
  const notification: NewNotification = {
    title: words(title),
    text: words(message),
    cameraId,
    image: isAddress ? picture : isPath ? houseUrl + picture : '',
  };
  if (!notification.title && !notification.text && !cameraId && !notification.image) return null;
  const seconds = typeof duration === 'string' ? parseFloat(duration) : duration;
  if (typeof seconds === 'number' && seconds >= 0) {
    notification.seconds = seconds === 0 ? null : Math.min(seconds, MAX_SECONDS);
  }
  if (words(tag)) notification.tag = `event:${words(tag)}`;
  return notification;
}
