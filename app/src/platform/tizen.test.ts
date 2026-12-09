import { beforeEach, expect, test, vi } from 'vitest';
import { createTizenPlatform } from './tizen';
import type { TizenApi } from './tizen-api';

const rect = { left: 10.4, top: 20.6, width: 300, height: 200 };

function setup() {
  const pendingSources: Array<() => void> = [];
  const application = {
    getAppsInfo: vi.fn((ok) => ok([{ id: 'a.b', show: true }])),
    launch: vi.fn((_id, ok) => ok()),
    launchAppControl: vi.fn((_control, _id, ok) => ok()),
  };
  const tvwindow = {
    setSource: vi.fn((_source, ok) => pendingSources.push(ok)),
    show: vi.fn<(...args: [() => void, ...unknown[]]) => void>((ok) => ok()),
    hide: vi.fn((ok) => ok()),
  };
  const tizen = {
    application,
    tvwindow,
    ApplicationControl: class {},
    systeminfo: {
      getPropertyValue: vi.fn((_property, ok) =>
        ok({
          connected: [
            { type: 'TV', number: 1 },
            { type: 'HDMI', number: 2 },
          ],
          disconnected: [{ type: 'HDMI', number: 1 }],
        }),
      ),
    },
  } as unknown as TizenApi;
  return { platform: createTizenPlatform(tizen), application, tvwindow, pendingSources };
}

async function setupWithSource() {
  const context = setup();
  const [source] = await context.platform.video.listSources();
  return { ...context, source: source! };
}

const isTransparent = () => document.documentElement.classList.contains('is-video-behind');

beforeEach(() => document.documentElement.classList.remove('is-video-behind'));

test('lists only HDMI inputs, with signal first', async () => {
  const sources = await setup().platform.video.listSources();
  expect(sources.map((s) => [s.id, s.hasSignal])).toEqual([
    ['HDMI2', true],
    ['HDMI1', false],
  ]);
});

test('previews in front of the page, in whole pixels', async () => {
  const { platform, source, tvwindow, pendingSources } = await setupWithSource();
  const shown = platform.video.showPreview(source, rect);
  pendingSources[0]!();
  expect(await shown).toBe(true);
  expect(tvwindow.show.mock.calls[0]!.slice(2)).toEqual([
    ['10px', '21px', '300px', '200px'],
    'MAIN',
  ]);
  expect(isTransparent()).toBe(false);
});

test('shows behind a transparent page until hidden', async () => {
  const { platform, source, tvwindow, pendingSources } = await setupWithSource();
  const shown = platform.video.showBehind(source);
  pendingSources[0]!();
  await shown;
  expect(tvwindow.show.mock.calls[0]![4]).toBe('BEHIND');
  expect(isTransparent()).toBe(true);
  await platform.video.hide();
  expect(isTransparent()).toBe(false);
});

test('hiding while the source is still loading cancels the preview', async () => {
  const { platform, source, tvwindow, pendingSources } = await setupWithSource();
  const shown = platform.video.showPreview(source, rect);
  await platform.video.hide();
  pendingSources[0]!();
  expect(await shown).toBe(false);
  expect(tvwindow.show).not.toHaveBeenCalled();
});

test('a failed full-screen video leaves the page opaque', async () => {
  const { platform, source, tvwindow, pendingSources } = await setupWithSource();
  tvwindow.show.mockImplementation((_ok, fail) => (fail as (e: Error) => void)(new Error('nope')));
  const shown = platform.video.showBehind(source);
  pendingSources[0]!();
  await expect(shown).rejects.toThrow('nope');
  expect(isTransparent()).toBe(false);
});

test('the native viewer falls back to an app control', async () => {
  const { platform, source, application, pendingSources } = await setupWithSource();
  application.launch.mockImplementation((_id, _ok, fail?: (e: Error) => void) =>
    fail!(new Error('nope')),
  );
  const opened = platform.video.openDirect(source);
  pendingSources[0]!();
  await opened;
  expect(application.launchAppControl).toHaveBeenCalledOnce();
});

test('missing Tizen APIs reject instead of crashing', async () => {
  const platform = createTizenPlatform({});
  await expect(platform.apps.list()).rejects.toThrow('tizen.application');
  await expect(platform.video.hide()).rejects.toThrow('tizen.tvwindow');
  expect(() => platform.keys.register()).not.toThrow();
});
