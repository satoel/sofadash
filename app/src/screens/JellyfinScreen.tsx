import { useEffect } from 'preact/hooks';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { t, trail, type Text } from '../i18n';
import { Screen } from '../navigation/Screen';
import { useReveal } from '../navigation/useReveal';
import { JELLYFIN_APP_ID, type MediaItem } from '../services/jellyfin/api';
import { useStore } from '../services/store';
import { ScreenHeader } from './ScreenHeader';

function Poster({
  item,
  row,
  onPress,
  onHold,
  onFocus,
}: {
  item: MediaItem;
  row: string;
  onPress(): void;
  onHold(): void;
  onFocus(node: HTMLElement): void;
}) {
  return (
    <Card
      id={`${row}:${item.id}`}
      className="poster"
      onPress={onPress}
      onHold={onHold}
      onFocus={onFocus}
    >
      <div class="poster__image">
        {item.image ? <img src={item.image} alt="" /> : <Icon name="film" size={64} />}
        {item.progress > 0 && (
          <div class="poster__progress">
            <div class="poster__done" style={{ width: `${Math.min(100, item.progress)}%` }} />
          </div>
        )}
      </div>
      <b class="poster__title">{item.title}</b>
      {item.detail && <span class="poster__detail">{item.detail}</span>}
    </Card>
  );
}

function Row(props: {
  id: string;
  title: Text;
  items: MediaItem[];
  open(item: MediaItem, isHeld: boolean): void;
  /** To bring the whole row into view. */
  onFocus(row: HTMLElement): void;
}) {
  const { viewport, reveal, style } = useReveal('x', 24);
  if (!props.items.length) return null;
  return (
    <section class="media-row">
      <h2 class="label media-row__title">{t(props.title)}</h2>
      <div class="media-row__viewport" ref={viewport}>
        <div class="media-row__strip" style={style}>
          {props.items.map((item) => (
            <Poster
              key={item.id}
              item={item}
              row={props.id}
              onPress={() => props.open(item, false)}
              onHold={() => props.open(item, true)}
              onFocus={(node) => {
                reveal(node);
                const row = node.closest('.media-row');
                if (row) props.onFocus(row as HTMLElement);
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

interface RowData {
  id: string;
  title: Text;
  items: MediaItem[];
}

/** What is on Jellyfin: what was left halfway, and what came in lately. */
export function JellyfinScreen() {
  const { jellyfin, settings, goTo, openApp } = useApp();
  const { status, resume, latest } = useStore(jellyfin.store);
  const options = useStore(settings).jellyfin;
  const { viewport, reveal, style } = useReveal('y', 24);

  useEffect(() => jellyfin.refresh(), []);

  function open(item: MediaItem, isHeld: boolean): void {
    const inApp = (options.openWith === 'app') !== isHeld;
    if (inApp) openApp(JELLYFIN_APP_ID);
    else goTo({ name: 'player', item, from: 'jellyfin' });
  }

  const rows: RowData[] = [];
  if (options.showResume) rows.push({ id: 'resume', title: 'Seguir viendo', items: resume });
  if (options.showLatest) rows.push({ id: 'latest', title: 'Agregado hace poco', items: latest });
  const isEmpty = rows.every(({ items }) => !items.length);
  const message: Text | null =
    status === 'offline'
      ? 'No se pudo conectar con Jellyfin. Reintentando…'
      : status === 'rejected'
        ? 'Jellyfin ya no acepta la conexión: volvé a entrar desde Ajustes.'
        : isEmpty
          ? status === 'loading'
            ? 'Cargando…'
            : 'No hay nada para mostrar todavía.'
          : null;

  return (
    <Screen name="jellyfin" fallback="app">
      <ScreenHeader path={trail('Inicio')} title="Jellyfin" />
      <div class="media" ref={viewport}>
        <div class="media__content" style={style}>
          {rows.map((row) => (
            <Row key={row.id} {...row} open={open} onFocus={reveal} />
          ))}
          {message && <p class="settings__note">{t(message)}</p>}
          <div class="media__actions">
            <Card
              id="app"
              className="choice"
              onPress={() => openApp(JELLYFIN_APP_ID)}
              onFocus={reveal}
            >
              <Icon name="film" size={32} />
              <span>{t('Abrir la app de Jellyfin')}</span>
            </Card>
          </div>
        </div>
      </div>
      <p class="media__hint">
        {t(
          options.openWith === 'app'
            ? 'OK abre la app de Jellyfin. Mantené OK para reproducir acá.'
            : 'OK reproduce acá. Mantené OK para abrir la app de Jellyfin.',
        )}
      </p>
    </Screen>
  );
}
