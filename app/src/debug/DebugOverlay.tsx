import type { VideoSource } from '../platform';
import { type BootMark, useBootMarks } from './boot';

/** Targets come from docs/spec.md (RNF-01 and phase 0). */
const ROWS: Array<{ mark: BootMark; label: string; target?: number }> = [
  { mark: 'domReady', label: 'DOM listo', target: 600 },
  { mark: 'firstRender', label: 'Primer pintado', target: 1500 },
  { mark: 'focusReady', label: 'Foco listo', target: 3500 },
  { mark: 'sources', label: 'Entradas' },
  { mark: 'apps', label: 'Lista de apps' },
];

interface DebugOverlayProps {
  lastKey: string;
  appCount: number;
  sources: VideoSource[];
}

export function DebugOverlay({ lastKey, appCount, sources }: DebugOverlayProps) {
  const marks = useBootMarks();
  return (
    <div class="debug">
      {ROWS.map(({ mark, label, target }) => {
        const ms = marks[mark];
        const status = ms === undefined || !target ? '' : ms <= target ? 'is-ok' : 'is-bad';
        return (
          <div class="debug__row" key={mark}>
            <span>
              {label}
              {target ? ` (≤ ${target})` : ''}
            </span>
            <b class={status}>{ms === undefined ? '—' : `${ms} ms`}</b>
          </div>
        );
      })}
      {sources.map(({ id, reported }) => (
        <div class="debug__row" key={id}>
          <span>{id}</span>
          <b>{reported}</b>
        </div>
      ))}
      <div class="debug__row">
        <span>Apps</span>
        <b>{appCount}</b>
      </div>
      <div class="debug__row">
        <span>Última tecla</span>
        <b>{lastKey || '—'}</b>
      </div>
      <div class="debug__row">
        <span>Motor</span>
        <b>{(/Chrom(?:e|ium)\/\d+/.exec(navigator.userAgent) || ['?'])[0]}</b>
      </div>
    </div>
  );
}
