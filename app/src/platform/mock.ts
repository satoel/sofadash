import { documentVisibility, FULL_SCREEN, setPageTransparent, sortSources } from './shared';
import type { PlatformAdapter, Rect, VideoSource } from './types';

const isFast = /[?&]fast\b/.test(location.search);
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, isFast ? 0 : ms));

const SOURCES: VideoSource[] = [
  { id: 'HDMI1', type: 'HDMI', number: 1, editName: '', hasSignal: false, reported: 'mock' },
  {
    id: 'HDMI2',
    type: 'HDMI',
    number: 2,
    editName: '',
    hasSignal: !/[?&]no-signal\b/.test(location.search),
    reported: 'mock',
  },
];

const APPS = [
  ['MoonLightS.MoonlightWasm', 'Moonlight'],
  ['AprZAARz4r.Jellyfin', 'Jellyfin'],
  ['MCmYXNxgcu.DisneyPlus', 'Disney+'],
  ['org.tizen.netflix-app', 'Netflix'],
  ['xvvl3S1bvH.TizenBrewStandalone', 'TizenBrew'],
] as const;

/** As some TVs do, the same app more than once. */
const TWINS = [
  ['com.samsung.tv.cobalt', 'YouTube'],
  ['com.samsung.tv.cobalt-yt', 'YouTube'],
] as const;

/** Browser stand-in for the TV, with the delays measured on the TU7100. */
export function createMockPlatform(): PlatformAdapter {
  let muted = false;
  let videoCall = 0;
  let firstShow = true;
  let layer: HTMLElement | null = null;

  function removeLayer() {
    if (layer) layer.remove();
    layer = null;
  }

  async function show(source: VideoSource, rect: Rect, behind: boolean): Promise<boolean> {
    const current = ++videoCall;
    await wait(firstShow ? 673 : 75);
    if (current !== videoCall) return false;
    firstShow = false;
    removeLayer();
    setPageTransparent(behind);
    layer = document.createElement('div');
    layer.className = 'mock-video';
    layer.textContent = source.hasSignal ? `PS5 · HDMI ${source.number}` : 'Sin señal';
    layer.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;z-index:${behind ? -1 : 10}`;
    document.body.appendChild(layer);
    return true;
  }

  return {
    kind: 'mock',
    apps: {
      async list() {
        await wait(2600);
        const extra = Array.from(
          { length: 32 },
          (_, i) => [`mock.app${i}`, `App ${i + 1}`] as const,
        );
        return [...APPS, ...(/[?&]twins\b/.test(location.search) ? TWINS : []), ...extra].map(
          ([id, name]) => ({
            id,
            name,
            show: true,
            iconPath: null,
          }),
        );
      },
      async launch(appId) {
        console.info('[mock] launch', appId);
      },
      async listModules() {
        await wait(400);
        return [
          { type: 'npm', name: '@foxreis/tizentube', title: 'TizenTube' },
          { type: 'gh', name: 'someone/example', title: 'Módulo de ejemplo' },
        ];
      },
      async launchModule({ name }) {
        console.info('[mock] launch module', name);
      },
      async launchWith(appId, operation, data) {
        console.info('[mock] launch with', appId, operation, data);
      },
    },
    video: {
      async listSources() {
        await wait(164);
        return sortSources(SOURCES);
      },
      showPreview: (source, rect) => show(source, rect, false),
      showBehind: (source) => show(source, FULL_SCREEN, true),
      async openDirect(source) {
        console.info('[mock] native viewer', source.id);
      },
      async hide() {
        videoCall++;
        setPageTransparent(false);
        removeLayer();
      },
    },
    audio: {
      isMuted: () => muted,
      setMuted(value) {
        muted = value;
        console.info('[mock] mute', value);
      },
      beep: () => console.info('[mock] beep'),
    },
    keys: {
      // Backspace, then 1 to 4.
      codes: { 8: 'back', 49: 'red', 50: 'green', 51: 'yellow', 52: 'blue' },
      register() {},
    },
    linker: {
      async start() {
        await wait(600);
        return 'http://192.168.0.24:8099';
      },
      poll: async () => ({ status: 'waiting' }),
      async stop() {},
    },
    sunshine: {
      async listApps() {
        await wait(900);
        return [
          { name: 'Desktop', id: 881448767, cover: null },
          { name: 'Steam Big Picture', id: 1093255277, cover: null },
          { name: 'Hades II', id: 312934617, cover: null },
        ];
      },
    },
    lookout: {
      async watch({ sourceId }) {
        console.info('[mock] watching the house while on', sourceId);
      },
      take: async () => ({ alert: null, sourceId: null }),
    },
    lifecycle: {
      ...documentVisibility,
      exit() {
        console.info('[mock] exit');
      },
    },
  };
}
