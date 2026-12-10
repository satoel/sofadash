import { preferredLanguage } from '../../i18n';
import { createStore } from '../store';
import type { HomeAssistantService, HomeState } from '.';

/** Browser only, to work on the design without Home Assistant. */
export function createSampleHome(): HomeAssistantService {
  const isSpanish = preferredLanguage() === 'es';
  const store = createStore<HomeState>({
    status: 'connected',
    isLinked: true,
    house: {
      lightsOn: 3,
      entities: [
        {
          id: 'light.a',
          kind: 'light',
          name: isSpanish ? 'Luces del living' : 'Living room lights',
          state: 'on',
          level: 60,
          on: true,
        },
        {
          id: 'climate.a',
          kind: 'climate',
          name: isSpanish ? 'Aire acondicionado' : 'Air conditioner',
          state: 'cool',
          level: 24,
          on: true,
        },
        {
          id: 'lock.a',
          kind: 'lock',
          name: isSpanish ? 'Puerta de entrada' : 'Front door',
          state: 'locked',
          level: null,
          on: false,
        },
        {
          id: 'camera.a',
          kind: 'camera',
          name: isSpanish ? 'Cámara de entrada' : 'Door camera',
          state: 'idle',
          level: null,
          on: false,
        },
      ],
      scenes: (isSpanish
        ? ['Cine', 'Gaming', 'Cena', 'Apagar todo']
        : ['Movie', 'Gaming', 'Dinner', 'All off']
      ).map((name) => ({ id: name, name })),
    },
  });
  const log = (what: string) => (id?: string) => console.info('[sample home]', what, id);
  return {
    store,
    start() {},
    signIn: async () => ({ status: 'wrong' }),
    link: async () => {},
    forget: log('forget'),
    toggle: log('toggle'),
    toggleLock: log('lock'),
    runScene: log('scene'),
  };
}
