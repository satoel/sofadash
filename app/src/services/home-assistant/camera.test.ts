import { expect, test } from 'vitest';
import { pictureUrl } from './camera';
import { entityFrom } from './entities';

const HOUSE = 'http://ha.test:8123';
const camera = (picture: string, state = 'idle') =>
  entityFrom('camera.a', { state, attributes: { entity_picture: picture } });

test('asks Home Assistant for a picture of the right size, new every time', () => {
  const entity = camera('/api/camera_proxy/camera.a?token=key');
  expect(pictureUrl(HOUSE, entity, 320, 5)).toBe(
    `${HOUSE}/api/camera_proxy/camera.a?token=key&width=320&height=180&time=5`,
  );
});

test('leaves whole addresses as they are', () => {
  expect(pictureUrl(HOUSE, camera('https://cam.test/a.jpg'), 320, 5)).toBe(
    'https://cam.test/a.jpg?width=320&height=180&time=5',
  );
});

test('a camera that is not there has no picture', () => {
  expect(pictureUrl(HOUSE, camera(''), 320, 5)).toBe(null);
  expect(pictureUrl(HOUSE, camera('/a?token=b', 'unavailable'), 320, 5)).toBe(null);
});
