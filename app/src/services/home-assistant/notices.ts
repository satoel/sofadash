import { APP_SLUG } from '../../brand';

/** A notification of Home Assistant: the ones behind its bell. */
export interface Notice {
  id: string;
  title: string;
  text: string;
  /** The id of a camera to show with it, if it asks for one. */
  camera?: string;
  /** How many seconds it wants to be shown for. 0 until somebody closes it. */
  duration?: number;
}

/** A message of `persistent_notification/subscribe`. */
export interface NoticesEvent {
  type: 'current' | 'added' | 'removed' | 'updated';
  notifications: Record<
    string,
    { notification_id: string; title?: string | null; message: string; created_at: string }
  >;
}

/**
 * Home Assistant has no room for more than a title and a text, and does not show the comments:
 * `<!-- sofadash camera=camera.door duration=20 -->`. Some notices carry words from strangers, so
 * this can only point at something of the house, and never at an address.
 */
const EXTRAS = new RegExp(`<!--\\s*${APP_SLUG}\\s([\\s\\S]*?)-->`);

function extrasOf(message: string): Pick<Notice, 'camera' | 'duration'> {
  const [, extras = ''] = EXTRAS.exec(message) || [];
  const [, camera] = /\bcamera=(camera\.\w+)/.exec(extras) || [];
  const [, duration] = /\bduration=(\d+)/.exec(extras) || [];
  return {
    ...(camera && { camera }),
    ...(duration && { duration: Number(duration) }),
  };
}

/** Notices are Markdown, and here they are just read. */
function plain(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Newest first. */
export function applyNotices(old: ReadonlyArray<Notice>, event: NoticesEvent): Notice[] {
  const changed = event.notifications;
  const kept = event.type === 'current' ? [] : old.filter(({ id }) => !changed[id]);
  if (event.type === 'removed') return kept;
  const added = Object.keys(changed)
    .sort((a, b) => (changed[a]!.created_at < changed[b]!.created_at ? 1 : -1))
    .map((id) => ({
      id,
      title: plain(changed[id]!.title || ''),
      text: plain(changed[id]!.message),
      ...extrasOf(changed[id]!.message),
    }));
  return added.concat(kept);
}
