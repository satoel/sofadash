import type { PlatformAdapter, Rect, VideoSource } from '../platform';
import type { AudioService } from './audio';
import type { SettingsService } from './settings';
import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';

const SOUND_DELAY_MS = 300;
const POLL_MS = 30000;

export interface HdmiState {
  sources: VideoSource[];
  /** Ids of the inputs that ever had signal: the rest are ports nobody uses. */
  seen: string[];
  /** False while the list is the one saved by the previous run. */
  fresh: boolean;
  /** The one input that should be playing. */
  liveId: string | null;
  soundOn: boolean;
}

export interface HdmiService {
  store: Store<HdmiState>;
  start(): void;
  refresh(): Promise<void>;
  /** The focus is on this input's card, or on none. */
  setFocus(sourceId: string | null): void;
  /** Plays an input on some part of the page. Call again whenever it moves. */
  attach(sourceId: string, rect: Rect): void;
  detach(sourceId: string): void;
  /** Stops the preview and gives the sound back, before leaving the app. */
  suspend(): void;
  resume(): void;
  /**
   * Leaves the sound of the TV to something else for a moment, if the preview had it muted: without
   * the picture, so that the input is not heard. False if there was no need.
   */
  giveWay(ms: number): boolean;
  openOverlay(sourceId: string): Promise<void>;
  /** The same, only to look at: without sound, unless inputs are always heard. */
  openBackground(sourceId: string): Promise<void>;
  closeOverlay(): void;
  openDirect(sourceId: string): Promise<void>;
}

const logError = (error: unknown) => console.error('HDMI', error);

export function createHdmi(
  platform: Pick<PlatformAdapter, 'video' | 'lifecycle'>,
  audio: AudioService,
  settings: SettingsService,
): HdmiService {
  const { video, lifecycle } = platform;
  const store = createStore<HdmiState>({
    sources: readJson<VideoSource[]>('sources', []),
    seen: readJson<string[]>('sources-seen', []),
    fresh: false,
    liveId: null,
    soundOn: false,
  });
  let mainId = readJson<string | null>('main-source', null);
  let focusedId: string | null = null;
  let attached: { id: string; rect: Rect } | null = null;
  let overlay: { id: string; isSilent: boolean } | null = null;
  let playing = false;
  let suspended = false;
  let soundTimer: ReturnType<typeof setTimeout> | undefined;
  let leaving: ReturnType<typeof setTimeout> | undefined;
  let comingBack: ReturnType<typeof setTimeout> | undefined;

  const patch = (change: Partial<HdmiState>) => store.set({ ...store.get(), ...change });

  function find(id: string): VideoSource {
    const source = store.get().sources.filter((s) => s.id === id)[0];
    if (!source) throw new Error(`Unknown video source ${id}`);
    return source;
  }

  function updateLive(): void {
    const { livePreview, hidden } = settings.get().hdmi;
    const candidates = livePreview
      ? store.get().sources.filter((s) => s.hasSignal && hidden.indexOf(s.id) < 0)
      : [];
    const live =
      candidates.filter((s) => s.id === focusedId)[0] ||
      candidates.filter((s) => s.id === mainId)[0] ||
      candidates[0];
    const liveId = live ? live.id : null;
    if (liveId !== store.get().liveId) patch({ liveId });
  }

  function updateSound(): void {
    clearTimeout(soundTimer);
    const { sound } = settings.get().hdmi;
    const isHeard = playing && !!attached && sound === 'always';
    if (store.get().soundOn !== isHeard) patch({ soundOn: isHeard });
    if (!playing || !attached) return;
    audio.previewMuted(!isHeard);
    if (sound !== 'focus' || attached.id !== focusedId) return;
    soundTimer = setTimeout(() => {
      audio.previewMuted(false);
      patch({ soundOn: true });
    }, SOUND_DELAY_MS);
  }

  function play(): void {
    if (!attached || suspended || !store.get().fresh) return;
    const current = attached;
    playing = true;
    updateSound(); // Muted before the picture shows up, so the input is never heard by surprise.
    video.showPreview(find(current.id), current.rect).catch((error) => {
      logError(error);
      if (attached === current) stop();
    });
  }

  function stop(): void {
    clearTimeout(leaving);
    if (!playing) return;
    playing = false;
    updateSound();
    audio.restore();
    video.hide().catch(logError);
  }

  async function showOverlay({ id, isSilent }: NonNullable<typeof overlay>): Promise<void> {
    stop();
    audio.restore();
    // Before the picture shows up, so that it is never heard by surprise.
    if (isSilent) audio.previewMuted(true);
    await video.showBehind(find(id));
  }

  function hideOverlay(): void {
    if (overlay && overlay.isSilent) audio.restore();
    video.hide().catch(logError);
  }

  function suspend(): void {
    clearTimeout(comingBack);
    suspended = true;
    stop();
    if (overlay) hideOverlay();
  }

  function resume(): void {
    clearTimeout(comingBack);
    suspended = false;
    play();
    if (overlay) showOverlay(overlay).catch(logError);
  }

  function rememberMain(id: string): void {
    mainId = id;
    writeJson('main-source', id);
  }

  async function refresh(): Promise<void> {
    const sources = await video.listSources();
    const { seen } = store.get();
    const added = sources.filter((s) => s.hasSignal && seen.indexOf(s.id) < 0).map((s) => s.id);
    writeJson('sources', sources);
    if (added.length) writeJson('sources-seen', seen.concat(added));
    patch({ sources, seen: seen.concat(added), fresh: true });
    updateLive();
  }

  updateLive();

  return {
    store,
    refresh,
    start() {
      setInterval(() => {
        if (lifecycle.isVisible()) refresh().catch(logError);
      }, POLL_MS);
      lifecycle.onVisibilityChange((visible) => {
        if (!visible) return suspend();
        resume();
        refresh().catch(logError);
      });
      let { sound } = settings.get().hdmi;
      settings.subscribe(() => {
        updateLive();
        if (sound === settings.get().hdmi.sound) return;
        sound = settings.get().hdmi.sound;
        updateSound();
      });
    },
    setFocus(id) {
      focusedId = id;
      updateLive();
      updateSound();
    },
    attach(id, rect) {
      clearTimeout(leaving);
      attached = { id, rect };
      play();
    },
    detach(id) {
      if (!attached || attached.id !== id) return;
      attached = null;
      clearTimeout(soundTimer);
      // The next screen may take the picture over: no need to go black, nor to let a bit of sound out.
      leaving = setTimeout(stop);
    },
    suspend,
    resume,
    giveWay(ms) {
      if (!audio.isSilencing()) return false;
      suspend();
      comingBack = setTimeout(resume, ms);
      return true;
    },
    async openOverlay(id) {
      rememberMain(id);
      overlay = { id, isSilent: false };
      await showOverlay(overlay);
    },
    async openBackground(id) {
      overlay = { id, isSilent: settings.get().hdmi.sound !== 'always' };
      await showOverlay(overlay);
    },
    closeOverlay() {
      hideOverlay();
      overlay = null;
    },
    async openDirect(id) {
      rememberMain(id);
      suspend();
      try {
        await video.openDirect(find(id));
      } catch (error) {
        resume();
        throw error;
      }
    },
  };
}
