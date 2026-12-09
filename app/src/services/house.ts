import type { IconName } from '../components/Icon';

/** What the home screen shows about the house. Comes from Home Assistant from phase 2 on. */
export interface House {
  weather: { temperature: string; summary: string };
  chips: Array<{ label: string; tone: 'ok' | 'accent' }>;
  entities: Array<{ id: string; icon: IconName; name: string; state: string; on: boolean }>;
  scenes: Array<{ id: string; name: string }>;
}

/** Browser only, to work on the design without Home Assistant. */
export function createSampleHouse(): House {
  return {
    weather: { temperature: '24°', summary: 'Despejado · Madrid' },
    chips: [
      { label: 'Home Assistant', tone: 'ok' },
      { label: '3 luces encendidas', tone: 'accent' },
    ],
    entities: [
      { id: 'light', icon: 'bulb', name: 'Luces del living', state: 'Encendidas · 60%', on: true },
      { id: 'climate', icon: 'snow', name: 'Aire acondicionado', state: 'Frío · 24°', on: true },
      { id: 'lock', icon: 'lock', name: 'Puerta de entrada', state: 'Cerrada', on: false },
      { id: 'cam', icon: 'camera', name: 'Cámara de entrada', state: 'Sin movimiento', on: false },
    ],
    scenes: [
      { id: 'cine', name: 'Cine' },
      { id: 'gaming', name: 'Gaming' },
      { id: 'cena', name: 'Cena' },
      { id: 'off', name: 'Apagar todo' },
    ],
  };
}
