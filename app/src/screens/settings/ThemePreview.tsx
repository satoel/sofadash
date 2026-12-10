import { Layout, type WidgetCatalog } from '../../themes/Layout';
import type { Theme } from '../../themes';

function Block({ width, height, soft }: { width?: number; height: number; soft?: boolean }) {
  const style = { height: `${height}px`, width: width ? `${width}px` : undefined };
  return <div class={`block${soft ? ' block--soft' : ''}`} style={style} />;
}

function Tiles({ columns, rows, height }: { columns: number; rows: number; height: number }) {
  return (
    <div class="blocks" style={{ flex: 1, gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {Array.from({ length: columns * rows }, (_, i) => (
        <Block key={i} height={height} soft />
      ))}
    </div>
  );
}

/** Each widget as plain blocks, about as big as the real thing. */
const BLOCKS: WidgetCatalog = {
  clock: { component: () => <Block width={380} height={130} /> },
  weather: { component: () => <Block width={300} height={80} soft /> },
  'launcher.row': {
    component: () => (
      <div class="blocks">
        <Block width={436} height={326} />
        <Tiles columns={6} rows={1} height={168} />
      </div>
    ),
  },
  'launcher.grid': {
    component: () => (
      <div class="row">
        <Block width={644} height={446} />
        <Tiles columns={3} rows={3} height={196} />
      </div>
    ),
  },
  keyhints: { component: () => <Block height={50} soft /> },
};

/** A theme's home in miniature, drawn from its own layout. */
export function ThemePreview({ theme }: { theme: Theme }) {
  const { bg } = theme.tokens.color as Record<string, string>;
  return (
    <div class="theme-card__preview" style={{ background: bg }}>
      <div class="theme-card__home">
        <Layout node={theme.layouts.home} catalog={BLOCKS} fill />
      </div>
    </div>
  );
}
