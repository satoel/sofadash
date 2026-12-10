import { Card } from '../../components/Card';
import { Icon } from '../../components/Icon';

interface ControlProps {
  id: string;
  title: string;
  text: string;
  on: boolean;
  onPress: () => void;
}

/** One of several exclusive options. */
export function Choice({ id, title, text, on, onPress }: ControlProps) {
  return (
    <Card id={id} className={`choice${on ? ' is-on' : ''}`} onPress={onPress}>
      <div class="choice__title">
        <b>{title}</b>
        <Icon name={on ? 'check' : 'circle'} size={32} />
      </div>
      <p class="choice__text">{text}</p>
    </Card>
  );
}

export function Toggle({ id, title, text, on, onPress }: ControlProps) {
  return (
    <Card id={id} className={`toggle${on ? ' is-on' : ''}`} onPress={onPress}>
      <div>
        <b class="toggle__title">{title}</b>
        <span class="toggle__text">{text}</span>
      </div>
      <span class="switch" />
    </Card>
  );
}
