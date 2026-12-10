import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import type { WidgetProps } from '../layouts/Layout';

const ICONS = { light: 'bulb', climate: 'snow', lock: 'lock', camera: 'camera' } as const;

export function HouseStatus() {
  const { house } = useApp();
  if (!house) return null;
  return (
    <div class="chips">
      {house.chips.map(({ label, tone }) => (
        <span class="chip" key={label}>
          <span class={`dot dot--${tone}`} />
          {label}
        </span>
      ))}
    </div>
  );
}

export function HouseSummary({ props }: WidgetProps) {
  const { house } = useApp();
  if (!house) return null;
  const max = typeof props.max === 'number' ? props.max : 4;
  return (
    <section>
      {typeof props.title === 'string' && <h2 class="label">{props.title}</h2>}
      <div class="row">
        {house.entities.slice(0, max).map(({ id, kind, name, state, on }) => (
          <Card id={`entity:${id}`} key={id} className={`entity${on ? ' is-on' : ''}`}>
            <Icon name={ICONS[kind]} size={44} />
            <div class="entity__text">
              <b>{name}</b>
              <span>{state}</span>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function Scenes() {
  const { house } = useApp();
  if (!house) return null;
  return (
    <div class="row row--pills">
      {house.scenes.map(({ id, name }) => (
        <Card id={`scene:${id}`} key={id} className="pill">
          {name}
        </Card>
      ))}
    </div>
  );
}
