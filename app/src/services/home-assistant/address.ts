/**
 * "192.168.0.10/lovelace" becomes "http://192.168.0.10:8123". Null if it makes no sense.
 * The same as in service/index.js, which cannot share code.
 */
export function houseAddress(text: string): string | null {
  return serverAddress(text, '8123');
}

/** Any server of the house, with the port it uses when none is written. */
export function serverAddress(text: string, defaultPort: string): string | null {
  const parts = /^(?:(https?):\/\/)?([a-z0-9.-]+|\[[0-9a-f:]+\])(?::(\d{1,5}))?(?:\/.*)?$/i.exec(
    text.trim(),
  );
  if (!parts) return null;
  const [, scheme, host, givenPort] = parts;
  const port = givenPort || (scheme ? '' : defaultPort);
  return `${scheme || 'http'}://${host}${port && `:${port}`}`.toLowerCase();
}
