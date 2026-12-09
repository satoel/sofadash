import type { PlatformAdapter, VideoSource } from './types';

export const FULL_SCREEN = { left: 0, top: 0, width: 1920, height: 1080 };

/** The page must be see-through for video placed behind it. Styled in styles.css. */
export function setPageTransparent(transparent: boolean): void {
  document.documentElement.classList.toggle('is-video-behind', transparent);
}

export function sortSources(sources: VideoSource[]): VideoSource[] {
  return sources
    .slice()
    .sort((a, b) => Number(b.hasSignal) - Number(a.hasSignal) || a.number - b.number);
}

export const documentVisibility: Pick<
  PlatformAdapter['lifecycle'],
  'isVisible' | 'onVisibilityChange'
> = {
  isVisible: () => !document.hidden,
  onVisibilityChange(listener) {
    const handler = () => listener(!document.hidden);
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  },
};
