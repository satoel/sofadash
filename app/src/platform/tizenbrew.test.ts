import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listTizenBrewModules } from './tizenbrew';

class FakeSocket {
  static last: FakeSocket;
  sent: string[] = [];
  closed = false;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  constructor(readonly url: string) {
    FakeSocket.last = this;
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.closed = true;
  }
  reply(message: unknown) {
    this.onmessage!({ data: JSON.stringify(message) });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', FakeSocket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('lists the modules, waits while they load, and hangs up', async () => {
  const modules = listTizenBrewModules();
  const socket = FakeSocket.last;
  socket.onopen!();
  expect(socket.sent).toEqual(['{"type":4}']);
  socket.reply({ type: 9, payload: null });
  socket.reply({ type: 4, payload: null });
  vi.advanceTimersByTime(500);
  expect(socket.sent).toHaveLength(2);
  socket.reply({
    type: 4,
    payload: [
      { fullName: 'npm/@foxreis/tizentube', appName: 'TizenTube' },
      { fullName: 'gh/me/mine', appName: 'Unknown Module' },
    ],
  });
  expect(await modules).toEqual([
    { type: 'npm', name: '@foxreis/tizentube', title: 'TizenTube' },
    { type: 'gh', name: 'me/mine', title: 'me/mine' },
  ]);
  expect(socket.closed).toBe(true);
});

test('gives up when TizenBrew is not there or never answers', async () => {
  const refused = expect(listTizenBrewModules()).rejects.toThrow('not running');
  FakeSocket.last.onerror!();
  await refused;
  const silent = expect(listTizenBrewModules()).rejects.toThrow('too long');
  vi.advanceTimersByTime(6000);
  await silent;
  expect(FakeSocket.last.closed).toBe(true);
});
