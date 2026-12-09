import { useEffect, useState } from 'preact/hooks';
import type { WidgetProps } from '../themes/Layout';
import { clockText } from './clock-text';

export function Clock({ props }: WidgetProps) {
  const [text, setText] = useState(() => clockText(new Date()));
  useEffect(() => {
    const timer = setInterval(() => {
      const next = clockText(new Date());
      setText((old) => (old.time === next.time && old.date === next.date ? old : next));
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div>
      {props.greeting === true && <p class="clock__greeting">{text.greeting}</p>}
      <h1 class="clock__time">{text.time}</h1>
      {props.date === true && <p class="clock__date">{text.date}</p>}
    </div>
  );
}
