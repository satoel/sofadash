import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app-context';
import { useStore } from '../services/store';
import type { WidgetProps } from '../layouts/Layout';
import { clockText } from './clock-text';

const minuteOf = (date: Date) => Math.floor(date.getTime() / 60000);

export function Clock({ props }: WidgetProps) {
  const { settings } = useApp();
  const { format } = useStore(settings).clock;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      const next = new Date();
      setNow((old) => (minuteOf(old) === minuteOf(next) ? old : next));
    }, 1000);
    return () => clearInterval(timer);
  }, []);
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
