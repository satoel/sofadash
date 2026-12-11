import { useApp } from '../app-context';
import { CameraPicture } from '../components/CameraPicture';
import type { Entity } from '../services/home-assistant/entities';
import { useStore } from '../services/store';

/** A camera, full screen. Back leaves. */
export function CameraScreen({ entityId }: { entityId: string }) {
  const { home } = useApp();
  const { house, cameras, rooms } = useStore(home.store);
  const places: Array<{ entities: Entity[] }> = [...(house ? house.tiles : []), ...(rooms || [])];
  const all = places.reduce((list, { entities }) => list.concat(entities), cameras);
  const camera = all.filter(({ id }) => id === entityId)[0];
  if (!camera) return null;
  return (
    <div class="camera-screen">
      <CameraPicture
        camera={camera}
        className="camera-screen__picture"
        width={1920}
        everyMs={500}
      />
      <span class="camera-screen__name">{camera.name}</span>
    </div>
  );
}
