import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../app-context';
import type { AppInfo } from '../platform';
import { useStore } from '../services/store';
import { Icon } from './Icon';

const PLAY = 'M26 22.5v19L43 32z';

/** A colored square with a drawing, in the size and shape of the icon of an app. */
function Badge({ color, children }: { color: string; children: ComponentChildren }) {
  return (
    <svg class="app-icon" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="14" fill={color} />
      {children}
    </svg>
  );
}

const line = (path: string) => (
  <path
    d={path}
    fill="none"
    stroke="#fff"
    stroke-width="4"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
);

/** Drawn here, for apps whose own icon is missing or is not the one everybody knows. */
export const APP_ICONS: Record<string, () => ComponentChildren> = {
  youtube: () => (
    <Badge color="#fff">
      <rect x="8" y="17" width="48" height="31" rx="9" fill="#f00" />
      <path d="M27 25.500v14L39.500 32.500z" fill="#fff" />
    </Badge>
  ),
  tizentube: () => (
    <Badge color="#1b1b1f">
      <rect x="8" y="17" width="48" height="31" rx="9" fill="#f00" />
      <path d="M27 25.500v14L39.500 32.500z" fill="#fff" />
    </Badge>
  ),
  play: () => (
    <Badge color="#3e63dd">
      <path d={PLAY} fill="#fff" />
    </Badge>
  ),
  film: () => (
    <Badge color="#8e4ec6">{line('M14 18h36v28H14zM22 18v28M42 18v28M14 32h8M42 32h8')}</Badge>
  ),
  tv: () => <Badge color="#0d9488">{line('M12 18h40v24H12zM24 50h16')}</Badge>,
  music: () => (
    <Badge color="#1f9d55">
      {line('M26 44V20l20-4v24')}
      <circle cx="21" cy="44" r="5" fill="#fff" />
      <circle cx="41" cy="40" r="5" fill="#fff" />
    </Badge>
  ),
  game: () => (
    <Badge color="#e5484d">
      {line('M20 24h24a8 8 0 0 1 8 8v4a6 6 0 0 1-11 3H23a6 6 0 0 1-11-3v-4a8 8 0 0 1 8-8z')}
      {line('M22 30v6M19 33h6M42 33h.1')}
    </Badge>
  ),
  web: () => (
    <Badge color="#0e7cc1">
      {line(
        'M32 14a18 18 0 1 0 0 36 18 18 0 0 0 0-36zM14 32h36M32 14c12 12 12 24 0 36M32 14c-12 12-12 24 0 36',
      )}
    </Badge>
  ),
  sport: () => (
    <Badge color="#d97706">
      {line('M32 14a18 18 0 1 0 0 36 18 18 0 0 0 0-36zM32 25l7 5-3 8h-8l-3-8z')}
    </Badge>
  ),
  kids: () => (
    <Badge color="#db2777">
      {line('M32 16a16 16 0 1 0 0 32 16 16 0 0 0 0-32zM25 28h.1M39 28h.1M24 36c4 6 12 6 16 0')}
    </Badge>
  ),
  settings: () => (
    <Badge color="#4b5563">{line('M14 22h20M42 22h8M38 17v10M14 42h8M30 42h20M26 37v10')}</Badge>
  ),
};

/** The ones whose own icon the TV does not give away. */
function iconFor({ name }: AppInfo): string | null {
  if (/tizentube/i.test(name)) return 'tizentube';
  return /^youtube\b/i.test(name) ? 'youtube' : null;
}

/** The icon the user picked, else a known one, else the app's own, else one for any app. */
export function AppIcon({ app }: { app: AppInfo }) {
  const { settings } = useApp();
  const chosen = (useStore(settings).dock.icons || {})[app.id];
  const [hasFailed, setHasFailed] = useState(false);
  const drawing = chosen || iconFor(app);
  if (drawing && drawing !== 'own' && APP_ICONS[drawing]) return <>{APP_ICONS[drawing]!()}</>;
  if (!app.iconPath || hasFailed) return <Icon name="app" size={48} />;
  return <img class="tile__icon" src={app.iconPath} onError={() => setHasFailed(true)} />;
}
