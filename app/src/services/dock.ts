import type { AppInfo } from '../platform';

export interface Dock {
  /** App ids in order, or null while the user has not chosen any. */
  pinned: string[] | null;
  hidden: string[];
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

export function visibleApps(apps: Apps, dock: Dock): AppInfo[] {
  return apps.filter((app) => dock.hidden.indexOf(app.id) < 0);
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
  if (!hidden) return { ...dock, hidden: others };
  return { ...setPinned(apps, dock, id, false), hidden: others.concat(id) };
}
