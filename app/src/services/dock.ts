import type { AppInfo } from '../platform';

export interface Dock {
  /** App ids in order, or null while the user has not chosen any. */
  pinned: string[] | null;
  hidden: string[];
  /** Names of the icons picked for some apps, by app id. */
  icons?: Record<string, string>;
  /** Ids of apps shown even if there is another with the same name. */
  kept?: string[];
}

/** Pinned until the user chooses, most wanted first. */
const SUGGESTED = [
  /moonlight/i,
  /tizentube/i,
  /tizenbrew/i,
  /jellyfin/i,
  /youtube/i,
  /netflix/i,
  /prime video/i,
  /disney/i,
  /spotify/i,
];
const MAX_SUGGESTED = 6;

type Apps = ReadonlyArray<AppInfo>;

/** The one that opens, of those with the same name that Samsung TVs list. */
const PREFERRED = /^111299001912$|\.cobalt-yt$/;

/** Whether another app with the same name is the one to show. */
function isDuplicate(apps: Apps, dock: Dock, app: AppInfo): boolean {
  const wanted = (dock.pinned || []).concat(dock.kept || []);
  if (wanted.indexOf(app.id) >= 0) return false;
  const name = app.name.trim().toLowerCase();
  const twins = apps.filter((other) => other.name.trim().toLowerCase() === name);
  if (twins.length < 2) return false;
  const score = ({ id, iconPath }: AppInfo) =>
    (wanted.indexOf(id) >= 0 ? 4 : 0) + (PREFERRED.test(id) ? 2 : 0) + (iconPath ? 1 : 0);
  const best = twins.reduce((a, b) => (score(b) > score(a) ? b : a));
  return best.id !== app.id;
}

export function isHidden(apps: Apps, dock: Dock, app: AppInfo): boolean {
  return dock.hidden.indexOf(app.id) >= 0 || isDuplicate(apps, dock, app);
}

export function visibleApps(apps: Apps, dock: Dock): AppInfo[] {
  return apps.filter((app) => !isHidden(apps, dock, app));
}

function suggestedApps(apps: Apps): AppInfo[] {
  const picked: AppInfo[] = [];
  for (const pattern of SUGGESTED) {
    for (const app of apps) {
      if (pattern.test(app.name) && picked.indexOf(app) < 0) picked.push(app);
    }
  }
  return picked.slice(0, MAX_SUGGESTED);
}

/** The apps on the home row. Ids of apps that are not installed are skipped. */
export function pinnedApps(apps: Apps, dock: Dock): AppInfo[] {
  const visible = visibleApps(apps, dock);
  if (!dock.pinned) return suggestedApps(visible);
  const pinned: AppInfo[] = [];
  for (const id of dock.pinned) {
    const app = visible.filter((candidate) => candidate.id === id)[0];
    if (app) pinned.push(app);
  }
  return pinned;
}

const idsOf = (apps: AppInfo[]) => apps.map((app) => app.id);

/** Ids that are pinned but cannot be shown now, kept in case their apps come back. */
function missingIds(apps: Apps, dock: Dock): string[] {
  const shown = idsOf(pinnedApps(apps, dock));
  return (dock.pinned || []).filter((id) => shown.indexOf(id) < 0);
}

export function setPinned(apps: Apps, dock: Dock, id: string, pinned: boolean): Dock {
  const others = idsOf(pinnedApps(apps, dock)).filter((other) => other !== id);
  const missing = missingIds(apps, dock).filter((other) => other !== id);
  return { ...dock, pinned: (pinned ? others.concat(id) : others).concat(missing) };
}

/** Moves a pinned app one place. Does nothing past either end. */
export function movePinned(apps: Apps, dock: Dock, id: string, step: -1 | 1): Dock {
  const ids = idsOf(pinnedApps(apps, dock));
  const from = ids.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return dock;
  ids.splice(from, 1);
  ids.splice(to, 0, id);
  return { ...dock, pinned: ids.concat(missingIds(apps, dock)) };
}

/** Hiding an app also takes it off the home row. */
export function setHidden(apps: Apps, dock: Dock, id: string, hidden: boolean): Dock {
  const others = dock.hidden.filter((other) => other !== id);
  const kept = (dock.kept || []).filter((other) => other !== id);
  if (!hidden) return { ...dock, hidden: others, kept: kept.concat(id) };
  return { ...setPinned(apps, dock, id, false), hidden: others.concat(id), kept };
}
