import { createMockPlatform } from './mock';
import { createTizenPlatform } from './tizen';
import type { TizenApi } from './tizen-api';
import type { PlatformAdapter } from './types';

export type * from './types';

export function createPlatform(): PlatformAdapter {
  // __DEV__ is false in the .wgt, so the mock is dropped from that bundle.
  if (__DEV__) return createMockPlatform();
  return createTizenPlatform((window as { tizen?: TizenApi }).tizen || {});
}
