import { useMemo } from 'preact/hooks';
import { useApp } from '../app-context';
import { useStore } from '../services/store';
import { findTheme } from '../themes';
import { accentOf } from '../themes/apply';
import { installedThemes } from '../themes/installed';

/** The theme's moving picture, behind every screen. */
export function Backdrop() {
  const { settings } = useApp();
  const { theme: choices, background } = useStore(settings);
  // A community theme that is updated or removed changes what is drawn.
  useStore(installedThemes());
  const theme = findTheme(choices.id);
  const accent = accentOf(theme, choices);
  const layers = useMemo(() => {
    const { background: picture } = theme.manifest;
    return (picture ? picture.layers : []).map((layer) => {
      const svg = (theme.assets[layer.src] || '').replace(/\$accent/g, accent);
      return { ...layer, url: `data:image/svg+xml,${encodeURIComponent(svg)}` };
    });
  }, [theme, accent]);

  if (background.mode === 'plain' || !layers.length) return null;
  return (
    <div class={`backdrop backdrop--${background.mode}`} aria-hidden="true">
      {layers.map(({ url, left, top, width, height, motion, seconds }, index) => (
        <img
          key={index}
          class={`backdrop__layer backdrop__layer--${motion}`}
          src={url}
          style={{
            left: `${left}px`,
            top: `${top}px`,
            width: `${width}px`,
            height: `${height}px`,
            animationDuration: seconds ? `${seconds}s` : undefined,
          }}
        />
      ))}
    </div>
  );
}
