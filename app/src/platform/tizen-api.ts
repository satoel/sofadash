/** The slice of the Tizen API verified in docs/platform-notes.md (getCurrentApplication aside). */
type Ok<T = void> = (value: T) => void;
type Fail = (error: unknown) => void;

export interface TizenVideoSource {
  type: string;
  number: number;
  editName?: string;
  signal?: boolean;
}

export interface TizenApi {
  application?: {
    getAppsInfo(
      ok: Ok<Array<{ id: string; name?: string; show?: boolean; iconPath?: string }>>,
      fail: Fail,
    ): void;
    launch(id: string, ok: Ok, fail: Fail): void;
    launchAppControl(control: unknown, id: string, ok: Ok, fail: Fail): void;
    /** Not verified on the TV yet: see docs/tv-checklist.md. */
    getCurrentApplication?(): { exit(): void; appInfo?: { packageId: string } };
  };
  ApplicationControl?: new (
    operation: string,
    uri?: string | null,
    mime?: string | null,
    category?: string | null,
    data?: unknown[] | null,
  ) => unknown;
  ApplicationControlData?: new (key: string, value: string[]) => unknown;
  systeminfo?: {
    getPropertyValue(
      property: 'VIDEOSOURCE',
      ok: Ok<{ connected?: TizenVideoSource[]; disconnected?: TizenVideoSource[] }>,
      fail: Fail,
    ): void;
  };
  tvwindow?: {
    setSource(source: TizenVideoSource, ok: Ok, fail: Fail, window: 'MAIN'): void;
    show(ok: Ok, fail: Fail, rect: string[], window: 'MAIN', zPosition?: 'BEHIND'): void;
    hide(ok: Ok, fail: Fail, window: 'MAIN'): void;
  };
  tvaudiocontrol?: {
    isMute(): boolean;
    setMute(mute: boolean): void;
    playSound(type: 'WARNING'): void;
  };
  tvinputdevice?: { registerKey(key: string): void };
}
