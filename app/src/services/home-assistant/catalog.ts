import { domainOf, isSupported } from './entities';
import type { States } from './states';

/** Something of the house that could be shown. */
export interface CatalogEntry {
  id: string;
  name: string;
  /** Empty if it is nowhere in particular. */
  area: string;
  areaId: string;
  category: Category;
}

export const CATEGORIES = [
  'lights',
  'switches',
  'climate',
  'readings',
  'doors',
  'covers',
  'locks',
  'cameras',
  'actions',
  'others',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** What Home Assistant knows about where its entities are. Any of it may be missing. */
export interface Registry {
  areas: Array<{ area_id: string; name: string }>;
  devices: Array<{ id: string; area_id: string | null }>;
  /** With the short names that Home Assistant uses here to save space. */
  entities: Array<{
    ei: string;
    ai?: string;
    di?: string;
    /** Hidden. */
    hb?: boolean;
    /** Settings and diagnostics of a device. */
    ec?: number;
  }>;
}

export const EMPTY_REGISTRY: Registry = { areas: [], devices: [], entities: [] };

const DOORS = ['door', 'window', 'opening', 'garage_door', 'motion', 'occupancy', 'presence'];
const READINGS = ['temperature', 'humidity'];

function categoryOf(id: string, deviceClass: unknown): Category {
  switch (domainOf(id)) {
    case 'light':
      return 'lights';
    case 'switch':
    case 'input_boolean':
      return 'switches';
    case 'climate':
    case 'fan':
      return 'climate';
    case 'cover':
      return 'covers';
    case 'lock':
      return 'locks';
    case 'camera':
      return 'cameras';
    case 'sensor':
      return READINGS.indexOf(String(deviceClass)) >= 0 ? 'readings' : 'others';
    case 'binary_sensor':
      return DOORS.indexOf(String(deviceClass)) >= 0 ? 'doors' : 'others';
    default:
      return 'actions';
  }
}

/** Everything that can be shown, by area and name. */
export function catalogFrom(
  states: States,
  registry: Registry,
  isListed: (id: string) => boolean = isSupported,
): CatalogEntry[] {
  const areaNames = new Map(registry.areas.map(({ area_id, name }) => [area_id, name]));
  const deviceAreas = new Map(registry.devices.map(({ id, area_id }) => [id, area_id]));
  const registered = new Map(registry.entities.map((entity) => [entity.ei, entity]));

  const entries: CatalogEntry[] = [];
  for (const id of Object.keys(states)) {
    if (!isListed(id)) continue;
    const entity = registered.get(id);
    if (entity && (entity.hb || entity.ec !== undefined)) continue;
    const areaId = entity && (entity.ai || (entity.di && deviceAreas.get(entity.di)));
    const { attributes } = states[id]!;
    entries.push({
      id,
      name: String(attributes.friendly_name || id),
      area: (areaId && areaNames.get(areaId)) || '',
      areaId: (areaId && areaNames.has(areaId) && areaId) || '',
      category: categoryOf(id, attributes.device_class),
    });
  }
  // Those without an area, last.
  const key = ({ area, name }: CatalogEntry) => `${area || '￿'}\n${name}`.toLowerCase();
  return entries.sort((a, b) => (key(a) < key(b) ? -1 : 1));
}
