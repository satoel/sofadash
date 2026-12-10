/** What the home screen shows about the house. Comes from Home Assistant from phase 2 on. */
export interface House {
  chips: Array<{ label: string; tone: 'ok' | 'accent' }>;
  entities: Array<{
    id: string;
    kind: 'light' | 'climate' | 'lock' | 'camera';
    name: string;
    state: string;
    on: boolean;
  }>;
  scenes: Array<{ id: string; name: string }>;
}

/** Browser only, to work on the design without Home Assistant. */
export function createSampleHouse(): House {
  return {
    chips: [
      { label: 'Home Assistant', tone: 'ok' },
      { label: '3 luces encendidas', tone: 'accent' },
    ],
    entities: [
      { id: 'light', kind: 'light', name: 'Luces del living', state: 'Encendidas · 60%', on: true },
      { id: 'climate', kind: 'climate', name: 'Aire acondicionado', state: 'Frío · 24°', on: true },
      { id: 'lock', kind: 'lock', name: 'Puerta de entrada', state: 'Cerrada', on: false },
      { id: 'cam', kind: 'camera', name: 'Cámara de entrada', state: 'Sin movimiento', on: false },
    ],
    scenes: [
      { id: 'cine', name: 'Cine' },
      { id: 'gaming', name: 'Gaming' },
      { id: 'cena', name: 'Cena' },
      { id: 'off', name: 'Apagar todo' },
    ],
  };
}
