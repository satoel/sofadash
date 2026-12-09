import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { PlatformAdapter } from './types';

export const PlatformContext = createContext<PlatformAdapter | null>(null);

export function usePlatform(): PlatformAdapter {
  const platform = useContext(PlatformContext);
  if (!platform) throw new Error('PlatformContext is missing');
  return platform;
}
