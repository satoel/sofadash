/** What Sunshine says about itself to anybody, without pairing. */
export interface ServerInfo {
  /** What Moonlight knows the PC by. */
  uniqueId: string;
  hostName: string;
}

/** "http://192.168.0.20:47990/" becomes "192.168.0.20". Null if it makes no sense. */
export function pcAddress(text: string): string | null {
  const parts = /^(?:https?:\/\/)?([a-z0-9.-]+|\[[0-9a-f:]+\])(?::\d{1,5})?(?:\/.*)?$/i.exec(
    text.trim(),
  );
  return parts && parts[1] ? parts[1].toLowerCase() : null;
}

/** Sunshine's plain port, where it tells who it is. */
export function serverInfoUrl(host: string): string {
  return `http://${host}:47989/serverinfo`;
}

const tag = (xml: string, name: string) => {
  const found = new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml);
  return found && found[1] ? found[1].trim() : '';
};

/** Null if it is not Sunshine, or anything like it, that answered. */
export function parseServerInfo(xml: string): ServerInfo | null {
  const uniqueId = tag(xml, 'uniqueid');
  if (!uniqueId) return null;
  return { uniqueId, hostName: tag(xml, 'hostname') };
}

/** Moonlight's app for Tizen, by Ndriqim Lahu: the one that opens a game when asked to. */
export const MOONLIGHT_ID = 'MoonLightS.MoonlightWasm';
/** What Smart Hub's preview tiles send, which Moonlight listens to. */
export const MOONLIGHT_OPERATION = 'http://samsung.com/appcontrol/operation/eden_resume';

/** As Smart Hub sends it: a JSON with a JSON inside. Without a game, the PC's list opens. */
export function moonlightPayload(serverUid: string, appId: number | null): Record<string, string> {
  const values = appId === null ? { serverUid } : { serverUid, appId };
  return { PAYLOAD: JSON.stringify({ values: JSON.stringify(values) }) };
}

/** The Home Assistant service that turns on what the user chose to wake the PC. */
export function wakeService(entityId: string): string | null {
  const domain = entityId.slice(0, entityId.indexOf('.'));
  if (domain === 'button' || domain === 'input_button') return `${domain}.press`;
  if (domain === 'switch' || domain === 'script') return `${domain}.turn_on`;
  return null;
}

export const isWaker = (entityId: string) => wakeService(entityId) !== null;
