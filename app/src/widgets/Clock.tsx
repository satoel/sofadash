import { useApp } from '../app-context';
import { useStore } from '../services/store';
import type { WidgetProps } from '../layouts/Layout';
import { clockText } from './clock-text';
import { useNow } from './useNow';

export function Clock({ props }: WidgetProps) {
  const { settings } = useApp();
  const { format } = useStore(settings).clock;
  const now = useNow();
  const text = clockText(now, format);
  return (
    <div>
      {props.greeting === true && <p class="clock__greeting">{text.greeting}</p>}
      <h1 class="clock__time">
        {text.time}
        {text.period && <span class="clock__period">{text.period}</span>}
      </h1>
      {props.date === true && <p class="clock__date">{text.date}</p>}
    </div>
  );
}
