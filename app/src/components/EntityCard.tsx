import { useApp } from '../app-context';
import { isRoomTile } from '../services/home-assistant/rooms';
import type { TileView } from '../services/home-assistant/tiles';
import { tileText } from '../widgets/entity-text';
import { CameraPicture } from './CameraPicture';
import { Card } from './Card';
import { TileIcon } from './EntityIcon';

/** At a glance, now and then is enough. */
const THUMBNAIL_MS = 10000;

export const isOn = ({ entities }: TileView) =>
  entities.some((entity) => entity.isOn && entity.domain !== 'binary_sensor');

interface EntityCardProps {
  tile: TileView;
  iconSize: number;
  onFocus?: (node: HTMLElement) => void;
}

/** Something of the house. OK turns it on or off, and holding it opens all there is to do. */
export function EntityCard({ tile, iconSize, onFocus }: EntityCardProps) {
  const { home, goTo } = useApp();
  const tileId = tile.id;
  const open = () => goTo({ name: 'house-tile', tileId });
  const camera = tile.entities.filter(({ domain }) => domain === 'camera')[0];
  const isOnlyCamera = camera !== undefined && tile.entities.length === 1;
  const from = isRoomTile(tileId) ? 'house' : 'home';
  const look = () => goTo({ name: 'camera', entityId: camera!.id, tileId, from });
  return (
    <Card
      id={isRoomTile(tileId) ? tileId : `entity:${tileId}`}
      className={`entity${isOn(tile) ? ' is-on' : ''}${camera ? ' entity--camera' : ''}`}
      onFocus={onFocus}
      // What cannot be turned on, or should not be by accident, opens instead.
      onPress={() => home.press(tile) || (isOnlyCamera ? look() : open())}
      onHold={open}
    >
      {camera && !camera.isMissing ? (
        <CameraPicture
          camera={camera}
          className="entity__picture"
          width={320}
          everyMs={THUMBNAIL_MS}
        />
      ) : (
        <TileIcon tile={tile} size={iconSize} />
      )}
      <div class="entity__text">
        <b>{tile.title}</b>
        <span>{tileText(tile)}</span>
      </div>
    </Card>
  );
}
