import { expect, test, vi } from 'vitest';
import { fetchWithin } from './async';

test('gives up when the answer takes too long, reading it included', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) =>
        init!.signal!.addEventListener('abort', () => reject(new Error('aborted'))),
      ),
  );
  const asked = fetchWithin(1000, 'http://tv.local/', {}, (response) => response.text(), fetcher);
  const failed = expect(asked).rejects.toThrow('aborted');
  await vi.advanceTimersByTimeAsync(1000);
  await failed;
  vi.useRealTimers();
});

test('passes what was asked and hands back what was read', async () => {
  const fetcher = vi.fn(async () => new Response('hola'));
  const init = { method: 'POST', body: '{}' };
  expect(await fetchWithin(1000, 'http://tv.local/', init, (r) => r.text(), fetcher)).toBe('hola');
  expect(fetcher.mock.calls[0]).toEqual([
    'http://tv.local/',
    expect.objectContaining({ method: 'POST', body: '{}', signal: expect.anything() }),
  ]);
});
