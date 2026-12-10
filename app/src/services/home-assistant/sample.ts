import { createStore } from '../store';
import type { HomeAssistantService, HomeState } from '.';

/** Browser only, to work on the design without Home Assistant. */
export function createSampleHome(): HomeAssistantService {
  const store = createStore<HomeState>({
    status: 'connected',
    isLinked: true,
    house: {
      lightsOn: 3,
      entities: [
        {
          id: 'light.a',
          kind: 'light',
          name: 'Luces del living',
          state: 'on',
          level: 60,
          on: true,
        },
        {
          id: 'climate.a',
          kind: 'climate',
          name: 'Aire acondicionado',
          state: 'cool',
          level: 24,
          on: true,
        },
        {
          id: 'lock.a',
          kind: 'lock',
          name: 'Puerta de entrada',
          state: 'locked',
          level: null,
          on: false,
        },
        {
          id: 'camera.a',
          kind: 'camera',
          name: 'Cámara de entrada',
          state: 'idle',
          level: null,
          on: false,
        },
      ],
      scenes: ['Cine', 'Gaming', 'Cena', 'Apagar todo'].map((name) => ({ id: name, name })),
    },
  });
  const log = (what: string) => (id?: string) => console.info('[sample home]', what, id);
  return {
    store,
    start() {},
    link: async () => {},
    forget: log('forget'),
    toggle: log('toggle'),
    toggleLock: log('lock'),
    runScene: log('scene'),
  };
}
