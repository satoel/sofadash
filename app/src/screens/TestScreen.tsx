import { setFocus } from '@noriginmedia/norigin-spatial-navigation';
import { useEffect, useState } from 'preact/hooks';
import { APP_NAME } from '../brand';
import { Card } from '../components/Card';
import { FocusGroup } from '../components/FocusGroup';
import { markBoot, useBootMarks } from '../debug/boot';
import { usePlatform } from '../platform/context';
import type { RemoteKey, VideoSource } from '../platform';
import { SourceCard } from './SourceCard';

const ROW = [1, 2, 3, 4];
const GRID = [1, 2, 3, 4, 5, 6, 7, 8];
const COLORS: Array<[RemoteKey, string]> = [
  ['red', 'Rojo'],
  ['green', 'Verde'],
  ['yellow', 'Amarillo'],
  ['blue', 'Azul'],
];

/** Phase 0 only: checks focus, remote keys and the video window on a real TV. */
export function TestScreen({ seenKeys }: { seenKeys: ReadonlyArray<RemoteKey> }) {
  const platform = usePlatform();
  const { domReady } = useBootMarks();
  const [sources, setSources] = useState<VideoSource[]>([]);
  const [liveId, setLiveId] = useState<string | null>(null);
  const [pressed, setPressed] = useState('');

  useEffect(() => {
    setFocus('row-1');
    platform.video
      .listSources()
      .then((list) => {
        setSources(list);
        markBoot('sources');
      })
      .catch((error) => console.error('Could not list sources', error));
    return platform.lifecycle.onVisibilityChange((visible) => {
      if (!visible) setLiveId(null);
    });
  }, []);

  return (
    <div class="screen">
      <header class="header">
        <div>
          <h1 class="title">
            {APP_NAME} {__VERSION__}
          </h1>
          <p class="subtitle">Pantalla de prueba</p>
        </div>
        <p class="subtitle">
          {domReady === undefined ? '' : `DOM listo en ${domReady} ms`}
          {pressed && ` · OK en ${pressed}`}
        </p>
      </header>

      <h2 class="label">Fila y entradas</h2>
      <FocusGroup focusKey="row" className="row">
        {ROW.map((n) => (
          <Card
            key={n}
            focusKey={`row-${n}`}
            onPress={() => setPressed(`Fila ${n}`)}
            onFocus={() => markBoot('focusReady')}
          >
            <div class="card__title">Fila {n}</div>
          </Card>
        ))}
        {sources.map((source) => (
          <SourceCard
            key={source.id}
            source={source}
            live={liveId === source.id}
            onToggle={() => setLiveId((id) => (id === source.id ? null : source.id))}
          />
        ))}
      </FocusGroup>

      <h2 class="label">Grilla</h2>
      <FocusGroup focusKey="grid" className="grid">
        {GRID.map((n) => (
          <Card key={n} focusKey={`grid-${n}`} onPress={() => setPressed(`Grilla ${n}`)}>
            <div class="card__title">Grilla {n}</div>
          </Card>
        ))}
      </FocusGroup>

      <footer class="footer">
        <div class="keys">
          {COLORS.map(([key, name]) => (
            <span class={`key key--${key}`} key={key}>
              {name} {seenKeys.indexOf(key) >= 0 ? '✓' : ''}
            </span>
          ))}
        </div>
        <span>Mantener azul: tiempos · Back: salir</span>
      </footer>
    </div>
  );
}
