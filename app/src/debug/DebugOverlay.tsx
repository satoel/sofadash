import { t, tName, type Text } from '../i18n';
import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { useStore } from '../services/store';
import { type BootMark, useBootMarks } from './boot';

/** Targets come from docs/spec.md (RNF-01 and phase 0). */
const TIMES: Array<{ mark: BootMark; label: Text | 'Home Assistant'; target?: number }> = [
  { mark: 'domReady', label: 'DOM listo', target: 600 },
  { mark: 'firstRender', label: 'Primer pintado', target: 1500 },
  { mark: 'focusReady', label: 'Foco listo', target: 3500 },
  { mark: 'sources', label: 'Entradas' },
  { mark: 'apps', label: 'Lista de apps' },
  { mark: 'house', label: 'Home Assistant', target: 4000 },
];

function Row({ label, value, status = '' }: { label: string; value: string; status?: string }) {
  return (
    <div class="debug__row">
      <span>{label}</span>
      <b class={status}>{value}</b>
    </div>
  );
}

function useLastKey(): string {
  const [lastKey, setLastKey] = useState('—');
  useEffect(() => {
    const onKeyDown = ({ keyCode }: KeyboardEvent) => setLastKey(String(keyCode));
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  return lastKey;
}

export function DebugOverlay() {
  const { apps, hdmi } = useApp();
  const marks = useBootMarks();
  const lastKey = useLastKey();
  const appCount = useStore(apps.store).length;
  const { sources } = useStore(hdmi.store);
  const engine = /(?:Chrom(?:e|ium)|Tizen)[/ ][\d.]+/.exec(navigator.userAgent);

  return (
    <div class="debug">
      <Row label={t('Versión')} value={__VERSION__} />
      {TIMES.map(({ mark, label, target }) => {
        const ms = marks[mark];
        const status = ms === undefined || !target ? '' : ms <= target ? 'is-ok' : 'is-bad';
        return (
          <Row
            key={mark}
            label={tName(label) + (target ? ` (≤ ${target})` : '')}
            value={ms === undefined ? '—' : `${ms} ms`}
            status={status}
          />
        );
      })}
      {sources.map(({ id, reported }) => (
        <Row key={id} label={id} value={reported} />
      ))}
      <Row label={t('Apps')} value={String(appCount)} />
      <Row label={t('Última tecla')} value={lastKey} />
      <Row label={t('Motor')} value={engine ? engine[0] : '?'} />
    </div>
  );
}
