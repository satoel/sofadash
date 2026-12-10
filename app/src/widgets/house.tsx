import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { TileIcon } from '../components/EntityIcon';
import { t, tName } from '../i18n';
import type { WidgetProps } from '../layouts/Layout';
import type { HomeStatus } from '../services/home-assistant';
import type { House } from '../services/home-assistant/house';
import type { TileView } from '../services/home-assistant/tiles';
import type { Settings } from '../services/settings';
import { useStore } from '../services/store';
import { tileText } from './entity-text';

const STATUS: Record<HomeStatus, { label: string; tone: 'ok' | 'muted' | 'alert' } | null> = {
  off: null,
  connecting: { label: 'Conectando con la casa', tone: 'muted' },
  connected: { label: 'Home Assistant', tone: 'ok' },
  offline: { label: 'Home Assistant sin conexión', tone: 'alert' },
  rejected: { label: 'Hay que volver a vincular Home Assistant', tone: 'alert' },
};

type Choices = Settings['homeAssistant'];

const tilesIn = (house: House | null, place: 'card' | 'chip', { showTiles }: Choices) =>
  house && showTiles ? house.tiles.filter((tile) => tile.place === place) : [];

export const hasCards = (house: House | null, choices: Choices) =>
  tilesIn(house, 'card', choices).length > 0;

export const hasScenes = (house: House | null, { showScenes }: Choices) =>
  !!house && showScenes && house.scenes.length > 0;

export function HouseStatus() {
  const { home, settings } = useApp();
  const { status, house } = useStore(home.store);
  const choices = useStore(settings).homeAssistant;
  const state = STATUS[status];
  // Trouble always shows.
  const showsState = state && (choices.showStatus || state.tone === 'alert');
  const lightsOn = house && choices.showLightsOn && status === 'connected' ? house.lightsOn : 0;
  return (
    <div class="chips">
      {tilesIn(house, 'chip', choices).map((tile) => (
        <span class={`chip${isOn(tile) ? ' is-on' : ''}`} key={tile.id}>
          <TileIcon tile={tile} size={24} />
          <span class="chip__text">
            {tile.title} <b>{tileText(tile)}</b>
          </span>
        </span>
      ))}
      {lightsOn > 0 && (
        <span class="chip">
          <span class="dot dot--accent" />
          {lightsOn === 1 ? t('1 luz encendida') : t('{n} luces encendidas', { n: lightsOn })}
        </span>
      )}
      {showsState && (
        <span class="chip">
          <span class={`dot dot--${state.tone}`} />
          {tName(state.label)}
        </span>
      )}
    </div>
  );
}

const isOn = ({ entities }: TileView) =>
  entities.some((entity) => entity.isOn && entity.domain !== 'binary_sensor');

export function HouseSummary({ variant, props }: WidgetProps) {
  const { home, settings, goTo } = useApp();
  const { house } = useStore(home.store);
  const choices = useStore(settings).homeAssistant;
  const max = typeof props.max === 'number' ? props.max : 6;
  const tiles = tilesIn(house, 'card', choices).slice(0, max);
  const columns = variant === 'grid' && tiles.length > 4 ? 3 : 2;
  return (
    <section>
      {typeof props.title === 'string' && <h2 class="label">{tName(props.title)}</h2>}
      <div
        class={`entities entities--${variant}`}
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
      >
        {tiles.map((tile) => {
          const open = () => goTo({ name: 'house-tile', tileId: tile.id });
          return (
            <Card
              id={`entity:${tile.id}`}
              key={tile.id}
              className={`entity${isOn(tile) ? ' is-on' : ''}`}
              // What cannot be turned on, or should not be by accident, opens instead.
              onPress={() => home.press(tile) || open()}
              onHold={open}
            >
              <TileIcon tile={tile} size={variant === 'compact' ? 32 : 44} />
              <div class="entity__text">
                <b>{tile.title}</b>
                <span>{tileText(tile)}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function Scenes({ props }: WidgetProps) {
  const { home } = useApp();
  const { house } = useStore(home.store);
  if (!house) return null;
  const max = typeof props.max === 'number' ? props.max : house.scenes.length;
  return (
    <div class="row row--pills">
      {house.scenes.slice(0, max).map(({ id, name }) => (
        <Card
          id={`scene:${id}`}
          key={id}
          className="pill pill--short"
          onPress={() => home.runScene(id)}
        >
          {name}
        </Card>
      ))}
    </div>
  );
}
