import { useApp } from '../app-context';
import { CameraPicture } from '../components/CameraPicture';
import { useStore } from '../services/store';

/** A camera, full screen. Back leaves. */
export function CameraScreen({ entityId }: { entityId: string }) {
  const { home } = useApp();
  const { house } = useStore(home.store);
  const all = (house ? house.tiles : []).reduce(
    (list, { entities }) => list.concat(entities),
    [] as NonNullable<typeof house>['tiles'][0]['entities'],
  );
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
