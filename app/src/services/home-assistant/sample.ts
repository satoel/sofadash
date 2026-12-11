import { preferredLanguage } from '../../i18n';
import { catalogFrom } from './catalog';
import type { Connect } from './client';
import type { EntitiesEvent, EntityState } from './states';

type House = Record<string, EntityState>;

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#8fb3cf"/><rect y="110" width="320" height="70" fill="#5c7a52"/><path d="M130 180l20-70h20l20 70z" fill="#b9b2a4"/><path d="M110 110V60l50-30 50 30v50z" fill="#d9cbb8"/><path d="M148 110V78h24v32z" fill="#6b4a35"/></svg>',
)}`;

function sampleStates(): House {
  const isSpanish = preferredLanguage() === 'es';
  const entity = (state: string, es: string, en: string, attributes = {}): EntityState => ({
    state,
    attributes: { friendly_name: isSpanish ? es : en, ...attributes },
  });
  const colors = { supported_color_modes: ['hs', 'color_temp'] };
  return {
    'light.living': entity('on', 'Luces del living', 'Living room lights', {
      ...colors,
      brightness: 153,
      rgb_color: [255, 170, 80],
    }),
    'light.wall': entity('on', 'Cocina', 'Kitchen', { supported_color_modes: ['onoff'] }),
    'light.strip': entity('on', 'Tira LED', 'LED strip', {
      ...colors,
      brightness: 200,
      rgb_color: [80, 120, 255],
    }),
    'switch.fan': entity('off', 'Ventilador', 'Fan plug'),
    'climate.living': entity('cool', 'Aire acondicionado', 'Air conditioner', {
      temperature: 24,
      current_temperature: 26.5,
      hvac_modes: ['off', 'cool', 'heat', 'fan_only'],
    }),
    'cover.living': entity('open', 'Persiana del living', 'Living room blind', {
      current_position: 70,
    }),
    'lock.door': entity('locked', 'Puerta de entrada', 'Front door'),
    'camera.door': entity('idle', 'Cámara de entrada', 'Door camera', { entity_picture: PICTURE }),
    'sensor.temperature': entity('23.44', 'Temperatura interior', 'Indoor temperature', {
      device_class: 'temperature',
      unit_of_measurement: '°C',
    }),
    'sensor.humidity': entity('48', 'Humedad interior', 'Indoor humidity', {
      device_class: 'humidity',
      unit_of_measurement: '%',
    }),
    'binary_sensor.window': entity('off', 'Ventana del cuarto', 'Bedroom window', {
      device_class: 'window',
    }),
    'scene.movie': entity('unknown', 'Cine', 'Movie'),
    'scene.gaming': entity('unknown', 'Gaming', 'Gaming'),
    'scene.dinner': entity('unknown', 'Cena', 'Dinner'),
    'scene.off': entity('unknown', 'Apagar todo', 'All off'),
  };
}

const AREAS: Record<string, string> = { living: 'Living', kitchen: 'Cocina', door: 'Entrada' };

const PLACES: Record<string, string> = {
  wall: 'kitchen',
  strip: 'living',
  fan: 'living',
  temperature: 'living',
  humidity: 'living',
  movie: 'living',
};

/** Browser only: a house made up to work without Home Assistant. It does what it is told. */
export const connectToSample: Connect = async (_url, _token, events) => {
  const states = sampleStates();
  const tell = (ids: string[]) => {
    const a: EntitiesEvent['a'] = {};
    for (const id of ids) {
      const entity = states[id];
      if (entity) a[id] = { s: entity.state, a: entity.attributes };
    }
    events.onEntities({ a });
  };

  function change(id: string, service: string, data: Record<string, unknown>): void {
    const entity = states[id];
    if (!entity) return;
    const { attributes } = entity;
    const action = service.split('.')[1];
    let { state } = entity;
    if (action === 'turn_off') state = 'off';
    if (action === 'turn_on' && id.indexOf('scene.') < 0) {
      state = id.indexOf('climate.') === 0 ? 'cool' : 'on';
    }
    if (action === 'open_cover') state = 'open';
    if (action === 'close_cover') state = 'closed';
    if (action === 'lock') state = 'locked';
    if (action === 'unlock') state = 'unlocked';
    if (action === 'set_hvac_mode') state = String(data.hvac_mode);
    const brightness = data.brightness_pct;
    states[id] = {
      state,
      attributes: {
        ...attributes,
        ...(typeof brightness === 'number' && { brightness: Math.round(brightness * 2.55) }),
        ...(data.rgb_color !== undefined && { rgb_color: data.rgb_color }),
        ...(data.temperature !== undefined && { temperature: data.temperature }),
        ...(data.position !== undefined && { current_position: data.position }),
      },
    };
  }

  events.onNotices({
    type: 'current',
    notifications: {
      washer: {
        notification_id: 'washer',
        title: preferredLanguage() === 'es' ? 'Terminó el lavarropas' : 'The washer is done',
        message: preferredLanguage() === 'es' ? 'Ciclo de 58 minutos' : 'A 58-minute cycle',
        created_at: '2026-01-01',
      },
    },
  });

  return {
    states,
    watch: async (ids) => tell(ids),
    async catalog(isListed) {
      const areas = Object.keys(AREAS).map((id) => ({ area_id: id, name: AREAS[id]! }));
      const entities = Object.keys(states).map((id) => {
        const place = id.split('.')[1]!;
        return { ei: id, ai: PLACES[place] || place };
      });
      return catalogFrom(states, { areas, devices: [], entities }, isListed);
    },
    async call(service, entities, data = {}) {
      console.info('[sample home]', service, entities.join(), JSON.stringify(data));
      entities.forEach((id) => change(id, service, data as Record<string, unknown>));
      tell(entities);
    },
    close() {},
  };
};
