/** The TV's errors are not instances of Error. */
export function describe(error: unknown): string {
  const { name, message } = (error || {}) as { name?: string; message?: string };
  return [name, message].filter(Boolean).join(': ') || String(error);
}

/** Only the message of an Error; the rest, as `describe` says it. */
export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : describe(error);
