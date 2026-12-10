import { t, tName } from '../i18n';
import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import { entityText } from './entity-text';
import type { WidgetProps } from '../layouts/Layout';
import type { HomeStatus } from '../services/home-assistant';
import { useStore } from '../services/store';

const ICONS = { light: 'bulb', climate: 'snow', lock: 'lock', camera: 'camera' } as const;

const STATUS: Record<HomeStatus, { label: string; tone: 'ok' | 'muted' | 'alert' } | null> = {
  off: null,
  connecting: { label: 'Conectando con la casa', tone: 'muted' },
  connected: { label: 'Home Assistant', tone: 'ok' },
  offline: { label: 'Home Assistant sin conexión', tone: 'alert' },
  rejected: { label: 'Hay que volver a vincular Home Assistant', tone: 'alert' },
};

function Chip({ label, tone }: { label: string; tone: string }) {
  return (
    <span class="chip">
      <span class={`dot dot--${tone}`} />
      {tName(label)}
    </span>
  );
}

export function HouseStatus() {
  const { home } = useApp();
  const { status, house } = useStore(home.store);
  const chip = STATUS[status];
  const lightsOn = house && status === 'connected' ? house.lightsOn : 0;
  return (
    <div class="chips">
      {chip && <Chip {...chip} />}
      {lightsOn > 0 && (
        <Chip
          label={lightsOn === 1 ? t('1 luz encendida') : t('{n} luces encendidas', { n: lightsOn })}
          tone="accent"
        />
      )}
    </div>
  );
}

export function HouseSummary({ variant, props }: WidgetProps) {
  const { home } = useApp();
  const { house } = useStore(home.store);
  if (!house) return null;
  const max = typeof props.max === 'number' ? props.max : 4;
  return (
    <section>
      {typeof props.title === 'string' && <h2 class="label">{tName(props.title)}</h2>}
      <div class={variant === 'grid' ? 'entities-grid' : 'row'}>
        {house.entities.slice(0, max).map((entity) => {
          const { id, kind, name, on } = entity;
          return (
            <Card
              id={`entity:${id}`}
              key={id}
              className={`entity${on ? ' is-on' : ''}`}
              onPress={kind === 'light' || kind === 'climate' ? () => home.toggle(id) : undefined}
              // A door never opens with a stray press.
              onHold={kind === 'lock' ? () => home.toggleLock(id) : undefined}
            >
              <Icon name={ICONS[kind]} size={44} />
              <div class="entity__text">
                <b>{name}</b>
                <span>{entityText(entity)}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function Scenes({ props }: WidgetProps) {
  const { home } = useApp();
  const { house } = useStore(home.store);
  if (!house) return null;
  const max = typeof props.max === 'number' ? props.max : house.scenes.length;
  return (
    <div class="row row--pills">
      {house.scenes.slice(0, max).map(({ id, name }) => (
        <Card id={`scene:${id}`} key={id} className="pill" onPress={() => home.runScene(id)}>
          {name}
        </Card>
      ))}
    </div>
  );
}
