import type { ComponentChildren } from 'preact';
import { useApp } from '../app-context';
import { CameraPicture } from '../components/CameraPicture';
import { Card } from '../components/Card';
import { iconOf } from '../components/EntityIcon';
import { Icon } from '../components/Icon';
import { ScrollArea } from '../components/ScrollArea';
import { Slider } from '../components/Slider';
import { t, trail } from '../i18n';
import { Screen } from '../navigation/Screen';
import { type Entity, isRunnable, isSwitchable } from '../services/home-assistant/entities';
import { findRoomTile, isRoomTile } from '../services/home-assistant/rooms';
import type { TileView } from '../services/home-assistant/tiles';
import { useStore } from '../services/store';
import { entityText, modeText, numberText, tileText } from '../widgets/entity-text';
import { ScreenHeader } from './ScreenHeader';
import { Action, Toggle } from './settings/controls';

const COLORS: Array<[number, number, number]> = [
  [255, 60, 60],
  [255, 120, 40],
  [255, 200, 60],
  [120, 230, 80],
  [40, 210, 160],
  [60, 190, 255],
  [60, 100, 255],
  [140, 80, 255],
  [255, 70, 200],
  [255, 130, 150],
];
/** In kelvin, and what each one looks like. */
const WHITES: Array<[number, string]> = [
  [2200, '#FFB45E'],
  [2700, '#FFCB8E'],
  [4000, '#FFEBD2'],
  [6500, '#E6EEFF'],
];

type Reveal = (node: HTMLElement) => void;
interface ControlsProps {
  entities: Entity[];
  reveal: Reveal;
}

const idsOf = (entities: Entity[]) => entities.map(({ id }) => id);

/** Everything that can be done with a tile of the home. */
export function HouseTileScreen({ tileId }: { tileId: string }) {
  const { home, goTo } = useApp();
  const { house, rooms } = useStore(home.store);
  const isOfRoom = isRoomTile(tileId);
  const tile = isOfRoom
    ? findRoomTile(rooms, tileId)
    : house && house.tiles.filter(({ id }) => id === tileId)[0];
  return (
    <Screen name="house-tile" startsOver>
      <ScreenHeader path={trail('Inicio', 'Casa')} title={tile ? tile.title : ''} />
      <ScrollArea>
        {(reveal) => (
          <div class="panel">
            {tile && <TileControls tile={tile} reveal={reveal} />}
            {!isOfRoom && (
              <div class="settings__row">
                <Action
                  id="edit"
                  title={t('Editar esta tarjeta')}
                  onFocus={reveal}
                  onPress={() => {
                    // Chosen automatically until now: from here on, by the user.
                    home.editTiles((tiles) => tiles);
                    goTo({ name: 'house-edit-tile', tileId });
                  }}
                />
              </div>
            )}
          </div>
        )}
      </ScrollArea>
    </Screen>
  );
}

function TileControls({ tile, reveal }: { tile: TileView; reveal: Reveal }) {
  const { home } = useApp();
  const present = tile.entities.filter(({ isMissing }) => !isMissing);
  const switchable = present.filter(isSwitchable);
  const of = (domain: Entity['domain']) => present.filter((entity) => entity.domain === domain);
  const isGroup = tile.entities.length > 1;
  return (
    <>
      <Cameras entities={of('camera')} tileId={tile.id} reveal={reveal} />
      {switchable.length > 0 && (
        <Toggle
          id="power"
          title={isGroup ? t('Todo') : tile.title}
          text={tileText({ ...tile, entities: switchable })}
          on={switchable.some(({ isOn }) => isOn)}
          onFocus={reveal}
          onPress={() => home.press(tile)}
        />
      )}
      <LightControls entities={of('light')} reveal={reveal} />
      {of('climate').map((entity) => (
        <ClimateControls key={entity.id} entities={[entity]} reveal={reveal} />
      ))}
      <FanControls entities={of('fan')} reveal={reveal} />
      <CoverControls entities={of('cover')} reveal={reveal} />
      {of('lock').map(({ id, name, isOn }) => (
        <Action
          key={id}
          id={`lock:${id}`}
          title={t(isOn ? 'Cerrar con llave' : 'Abrir la cerradura')}
          text={name}
          onFocus={reveal}
          onPress={() => home.call(isOn ? 'lock.lock' : 'lock.unlock', [id])}
        />
      ))}
      {present.filter(isRunnable).map((entity) => (
        <Action
          key={entity.id}
          id={`run:${entity.id}`}
          title={entity.name}
          value={t('Activar')}
          onFocus={reveal}
          onPress={() => home.press({ ...tile, entities: [entity] })}
        />
      ))}
      <Members tile={tile} reveal={reveal} />
    </>
  );
}

/** What the cameras see. OK shows one full screen. */
function Cameras({ entities, tileId, reveal }: ControlsProps & { tileId: string }) {
  const { goTo } = useApp();
  if (!entities.length) return null;
  return (
    <div class={`cameras${entities.length > 1 ? ' cameras--many' : ''}`}>
      {entities.map((camera) => (
        <Card
          key={camera.id}
          id={`camera:${camera.id}`}
          className="cameras__one"
          onFocus={reveal}
          onPress={() => goTo({ name: 'camera', entityId: camera.id, tileId, from: 'house-tile' })}
        >
          <CameraPicture camera={camera} className="cameras__picture" width={960} everyMs={2000} />
          <span class="cameras__name">{camera.name}</span>
        </Card>
      ))}
    </div>
  );
}

/** What a group is made of, or the reading of a sensor. */
function Members({ tile, reveal }: { tile: TileView; reveal: Reveal }) {
  const { home } = useApp();
  const isGroup = tile.entities.length > 1;
  const listed = tile.entities.filter(
    (entity) =>
      !isRunnable(entity) &&
      // Those that can be seen are above.
      (entity.domain !== 'camera' || entity.isMissing) &&
      (isGroup || !isSwitchable(entity)),
  );
  if (!listed.length) return null;
  return (
    <>
      {isGroup && <h2 class="label settings__label">{t('Qué incluye')}</h2>}
      {listed.map((entity) =>
        isSwitchable(entity) && !entity.isMissing ? (
          <Toggle
            key={entity.id}
            id={`member:${entity.id}`}
            title={entity.name}
            text={entityText(entity)}
            on={entity.isOn}
            onFocus={reveal}
            onPress={() => home.press({ ...tile, entities: [entity] })}
          />
        ) : (
          <div class="reading" key={entity.id}>
            <Icon name={iconOf(entity)} size={36} />
            <span class="reading__name">{entity.name}</span>
            <b>{entityText(entity)}</b>
          </div>
        ),
      )}
    </>
  );
}

function Swatch({
  id,
  color,
  on,
  onPress,
  onFocus,
}: {
  id: string;
  color: string;
  on?: boolean;
  onPress: () => void;
  onFocus: Reveal;
}) {
  return (
    <Card id={id} className="swatch" onPress={onPress} onFocus={onFocus}>
      <div class="swatch__color" style={{ background: color }}>
        {on && <Icon name="check" size={36} />}
      </div>
    </Card>
  );
}

function Swatches({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <>
      <h2 class="label settings__label">{title}</h2>
      <div class="swatches">{children}</div>
    </>
  );
}

/** Of all the lights of the tile at once. */
function LightControls({ entities, reveal }: ControlsProps) {
  const { home } = useApp();
  const turnOn = (lights: Entity[], data: object) =>
    home.call('light.turn_on', idsOf(lights), data);
  const dimmable = entities.filter(({ light }) => light!.dims);
  const colored = entities.filter(({ light }) => light!.colors);
  const white = entities.filter(({ light }) => light!.whites);
  const brightness = Math.max(0, ...dimmable.map(({ level }) => level || 0));
  const rgb = colored.filter(({ isOn }) => isOn).map(({ light }) => light!.rgb)[0];
  return (
    <>
      {dimmable.length > 0 && (
        <Slider
          id="brightness"
          title={t('Brillo')}
          value={brightness}
          min={0}
          max={100}
          step={10}
          text={(value) => `${value}%`}
          onFocus={reveal}
          onChange={(value) =>
            value === 0
              ? home.call('light.turn_off', idsOf(dimmable))
              : turnOn(dimmable, { brightness_pct: value })
          }
        />
      )}
      {colored.length > 0 && (
        <Swatches title={t('Color')}>
          {COLORS.map((color) => (
            <Swatch
              key={color.join()}
              id={`color:${color.join()}`}
              color={`rgb(${color.join()})`}
              on={!!rgb && rgb.join() === color.join()}
              onFocus={reveal}
              onPress={() => turnOn(colored, { rgb_color: color })}
            />
          ))}
        </Swatches>
      )}
      {white.length > 0 && (
        <Swatches title={t('Blancos')}>
          {WHITES.map(([kelvin, color]) => (
            <Swatch
              key={kelvin}
              id={`white:${kelvin}`}
              color={color}
              onFocus={reveal}
              onPress={() => turnOn(white, { color_temp_kelvin: kelvin })}
            />
          ))}
        </Swatches>
      )}
    </>
  );
}

function ClimateControls({ entities, reveal }: ControlsProps) {
  const { home } = useApp();
  const { id, state, climate } = entities[0]!;
  const { current, target, min, max, step, modes } = climate!;
  return (
    <>
      {current !== null && (
        <div class="reading">
          <Icon name="thermometer" size={36} />
          <span class="reading__name">{t('Temperatura del ambiente')}</span>
          <b>{numberText(current)}°</b>
        </div>
      )}
      {target !== null && (
        <Slider
          id={`target:${id}`}
          title={t('Temperatura')}
          value={target}
          min={min}
          max={max}
          step={step}
          text={(value) => `${numberText(value)}°`}
          onFocus={reveal}
          onChange={(value) => home.call('climate.set_temperature', [id], { temperature: value })}
        />
      )}
      {modes.length > 0 && (
        <>
          <h2 class="label settings__label">{t('Modo')}</h2>
          <div class="pills">
            {modes.map((mode) => (
              <Card
                key={mode}
                id={`mode:${id}:${mode}`}
                className={`pill background-mode${mode === state ? ' is-on' : ''}`}
                onFocus={reveal}
                onPress={() => home.call('climate.set_hvac_mode', [id], { hvac_mode: mode })}
              >
                {modeText(mode)}
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function FanControls({ entities, reveal }: ControlsProps) {
  const { home } = useApp();
  const speeds = entities.map(({ level }) => level).filter((level) => level !== null);
  if (!speeds.length) return null;
  return (
    <Slider
      id="speed"
      title={t('Velocidad')}
      value={Math.max(...(speeds as number[]))}
      min={0}
      max={100}
      step={10}
      text={(value) => `${value}%`}
      onFocus={reveal}
      onChange={(value) => home.call('fan.set_percentage', idsOf(entities), { percentage: value })}
    />
  );
}

function CoverControls({ entities, reveal }: ControlsProps) {
  const { home } = useApp();
  if (!entities.length) return null;
  const actions = [
    { service: 'cover.open_cover', title: t('Abrir') },
    { service: 'cover.stop_cover', title: t('Frenar') },
    { service: 'cover.close_cover', title: t('Cerrar') },
  ];
  const placed = entities.filter(({ level }) => level !== null);
  return (
    <>
      <div class="pills">
        {actions.map(({ service, title }) => (
          <Card
            key={service}
            id={service}
            className="pill"
            onFocus={reveal}
            onPress={() => home.call(service, idsOf(entities))}
          >
            {title}
          </Card>
        ))}
      </div>
      {placed.length > 0 && (
        <Slider
          id="position"
          title={t('Apertura')}
          value={placed[0]!.level!}
          min={0}
          max={100}
          step={10}
          text={(value) => `${value}%`}
          onFocus={reveal}
          onChange={(value) =>
            home.call('cover.set_cover_position', idsOf(placed), { position: value })
          }
        />
      )}
    </>
  );
}
