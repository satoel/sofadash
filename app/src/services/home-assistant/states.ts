export interface EntityState {
  state: string;
  attributes: Record<string, unknown>;
}

export type States = Readonly<Record<string, EntityState>>;

/** A message of Home Assistant's `subscribe_entities`: added, changed and removed entities. */
export interface EntitiesEvent {
  a?: Record<string, { s: string; a?: Record<string, unknown> }>;
  c?: Record<string, { '+'?: { s?: string; a?: Record<string, unknown> }; '-'?: { a?: string[] } }>;
  r?: string[];
}

export function applyEvent(states: States, { a = {}, c = {}, r = [] }: EntitiesEvent): States {
  const next: Record<string, EntityState> = { ...states };
  for (const id of Object.keys(a)) {
    next[id] = { state: a[id]!.s, attributes: a[id]!.a || {} };
  }
  for (const id of Object.keys(c)) {
    const old = next[id];
    if (!old) continue;
    const { '+': added = {}, '-': removed = {} } = c[id]!;
    const attributes = { ...old.attributes, ...added.a };
    for (const name of removed.a || []) delete attributes[name];
    next[id] = { state: added.s === undefined ? old.state : added.s, attributes };
  }
  for (const id of r) delete next[id];
  return next;
}
