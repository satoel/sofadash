import { useEffect } from 'preact/hooks';
import { useApp } from '../app-context';

/** The input, full screen behind a see-through page. Notifications go on top from phase 2 on. */
export function OverlayScreen({ sourceId }: { sourceId: string }) {
  const { hdmi, goTo } = useApp();
  useEffect(() => {
    hdmi.openOverlay(sourceId).catch((error) => {
      console.error('Could not open the input', error);
      goTo({ name: 'home' });
    });
    return () => hdmi.closeOverlay();
  }, [sourceId]);
  return null;
}
