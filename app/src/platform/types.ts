export interface AppInfo {
  id: string;
  name: string;
  show: boolean;
  iconPath: string | null;
}

export interface TizenBrewModule {
  /** Where TizenBrew downloads it from: "npm" or "gh". */
  type: string;
  /** As TizenBrew knows it, e.g. "@foxreis/tizentube". */
  name: string;
  title: string;
}

export interface VideoSource {
  /** Stable key, e.g. "HDMI2". */
  id: string;
  type: string;
  number: number;
  /** Name reported by the TV. Empty on the TU7100. */
  editName: string;
  hasSignal: boolean;
  /** What the TV said about its signal, for the debug panel. */
  reported: string;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type RemoteKey = 'back' | 'red' | 'green' | 'yellow' | 'blue';

/** What the user entered on the phone: a token, or the code of a sign-in to trade for one. */
export type LinkResult =
  { url: string; token: string } | { url: string; code: string; clientId: string };

/** What the phone sent to install a theme: as typed, for the app to read and check. */
export interface ThemeLinkResult {
  theme: string;
}

/** What the phone is for. */
export type LinkPurpose = 'home-assistant' | 'theme';

export interface LinkPoll<Result = LinkResult> {
  status: 'waiting' | 'opened' | 'done' | 'gone';
  /** Once, when done. */
  result?: Result;
}

/** A game as Sunshine lists it, with what Moonlight needs to open it. */
export interface SunshineApp {
  name: string;
  /** What Moonlight knows it by. Null if it could not be worked out. */
  id: number | null;
  /** Its picture as a data URL, if it has one. */
  cover: string | null;
}

/** What the service watches in Home Assistant while the TV is on an input in direct mode. */
export interface LookoutRequest {
  url: string;
  token: string;
  /** The input to go back to. */
  sourceId: string;
  /** Entity ids, or empty. */
  doorbell: string;
  alarm: string;
  /** The event of automations, or empty. */
  event: string;
}

/** What brought the app to the front. The data of an event is as an automation sent it. */
export type LookoutAlert = { kind: 'doorbell' | 'alarm' } | { kind: 'event'; data: unknown };

export interface LookoutAnswer {
  alert: LookoutAlert | null;
  sourceId: string | null;
}

export interface PlatformAdapter {
  readonly kind: 'tizen' | 'mock';
  apps: {
    /** Slow on a real TV (2.6 to 3.7 s): never await it before painting. */
    list(): Promise<AppInfo[]>;
    launch(appId: string): Promise<void>;
    /** Only when the user asks: it can get in the way of TizenBrew while it opens. */
    listModules(): Promise<TizenBrewModule[]>;
    launchModule(module: TizenBrewModule, tizenBrewId: string): Promise<void>;
    /** Opens an app with something for it to do, as Smart Hub does. */
    launchWith(appId: string, operation: string, data: Record<string, string>): Promise<void>;
  };
  /** The TV has a single video window, so each call replaces whatever was showing. */
  video: {
    /** HDMI inputs, the ones with signal first. */
    listSources(): Promise<VideoSource[]>;
    /** Live video in front of the page. Resolves false if a later call replaced it. */
    showPreview(source: VideoSource, rect: Rect): Promise<boolean>;
    /** Full-screen video behind the page. Resolves false if a later call replaced it. */
    showBehind(source: VideoSource): Promise<boolean>;
    /** Leaves the app and opens the TV's native viewer. */
    openDirect(source: VideoSource): Promise<void>;
    hide(): Promise<void>;
  };
  /** Global TV mute. Whoever changes it must restore the user's state. */
  audio: {
    isMuted(): boolean;
    setMuted(muted: boolean): void;
    /** One of the TV's own sounds. */
    beep(): void;
  };
  keys: {
    readonly codes: Readonly<Record<number, RemoteKey>>;
    /** Asks the TV to send the color keys to the app. */
    register(): void;
  };
  /** Lets a phone in the same network link Home Assistant, or send a theme to install. */
  linker: {
    /** Resolves to the address that the phone has to open. The secret is for the other calls. */
    start(pin: string, secret: string, language: string, purpose?: LinkPurpose): Promise<string>;
    poll<Result = LinkResult>(secret: string): Promise<LinkPoll<Result>>;
    stop(secret: string): Promise<void>;
  };
  /**
   * Asks Sunshine's web interface for its games, through the TV's Node: the page could not get
   * past its certificate. The password only passes through.
   */
  sunshine: {
    listApps(host: string, username: string, password: string): Promise<SunshineApp[]>;
  };
  /** The service keeps an eye on the house while the page sleeps behind an input. */
  lookout: {
    watch(request: LookoutRequest): Promise<void>;
    /** What happened meanwhile, once. Also the end of watching. */
    take(): Promise<LookoutAnswer>;
  };
  lifecycle: {
    isVisible(): boolean;
    onVisibilityChange(listener: (visible: boolean) => void): () => void;
    exit(): void;
  };
}
