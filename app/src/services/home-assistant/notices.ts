/** A notification of Home Assistant: the ones behind its bell. */
export interface Notice {
  id: string;
  title: string;
  text: string;
}

/** A message of `persistent_notification/subscribe`. */
export interface NoticesEvent {
  type: 'current' | 'added' | 'removed' | 'updated';
  notifications: Record<
    string,
    { notification_id: string; title?: string | null; message: string; created_at: string }
  >;
}

/** Notices are Markdown, and here they are just read. */
function plain(text: string): string {
  return text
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
    }));
  return added.concat(kept);
}
