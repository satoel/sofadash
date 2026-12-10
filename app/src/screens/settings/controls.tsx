import { Card } from '../../components/Card';
import { Icon } from '../../components/Icon';

interface ControlProps {
  id: string;
  title: string;
  text?: string;
  onPress: () => void;
  onFocus?: (node: HTMLElement) => void;
}

/** One of several exclusive options. */
export function Choice(props: ControlProps & { on: boolean }) {
  const { id, title, text, on, onPress, onFocus } = props;
  return (
    <Card id={id} className={`choice${on ? ' is-on' : ''}`} onPress={onPress} onFocus={onFocus}>
      <div class="choice__title">
        <b>{title}</b>
        <Icon name={on ? 'check' : 'circle'} size={32} />
      </div>
      {text && <p class="choice__text">{text}</p>}
    </Card>
  );
}

export function Toggle(props: ControlProps & { on: boolean }) {
  const { id, title, text, on, onPress, onFocus } = props;
  return (
    <Card id={id} className={`toggle${on ? ' is-on' : ''}`} onPress={onPress} onFocus={onFocus}>
      <div class="toggle__words">
        <b class="toggle__title">{title}</b>
        {text && <span class="toggle__text">{text}</span>}
      </div>
      <span class="switch" />
    </Card>
  );
}

/** Opens something or does something, optionally showing the current value. */
export function Action(props: ControlProps & { value?: string }) {
  const { id, title, text, value, onPress, onFocus } = props;
  return (
    <Card id={id} className="toggle" onPress={onPress} onFocus={onFocus}>
      <div class="toggle__words">
        <b class="toggle__title">{title}</b>
        {text && <span class="toggle__text">{text}</span>}
      </div>
      {value && <span class="toggle__value">{value}</span>}
    </Card>
  );
}
