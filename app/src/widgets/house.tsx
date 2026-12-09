import { useApp } from '../app-context';
import { Card } from '../components/Card';
import { Icon } from '../components/Icon';
import type { WidgetProps } from '../themes/Layout';

export function Weather() {
  const { house } = useApp();
  if (!house) return null;
  return (
    <div class="weather">
      <span class="weather__temperature">{house.weather.temperature}</span>
      <span class="weather__summary">{house.weather.summary}</span>
    </div>
  );
}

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
        {house.entities.slice(0, max).map(({ id, icon, name, state, on }) => (
          <Card id={`entity:${id}`} key={id} className={`entity${on ? ' is-on' : ''}`}>
            <Icon name={icon} size={44} />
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
