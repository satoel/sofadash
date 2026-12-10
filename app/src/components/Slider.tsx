import { useEffect, useRef, useState } from 'preact/hooks';
import { Card } from './Card';

const SEND_MS = 350;
/** How long to show what the user asked for, until the real value catches up. */
const FORGET_MS = 3000;

interface SliderProps {
  id: string;
  title: string;
  value: number;
  min: number;
  max: number;
  step: number;
  text: (value: number) => string;
  onChange: (value: number) => void;
  onFocus?: (node: HTMLElement) => void;
}

/** Moves with left and right. */
export function Slider(props: SliderProps) {
  const { id, title, value, min, max, step, text, onChange, onFocus } = props;
  const [draft, setDraft] = useState<number | null>(null);
  const send = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const forget = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const shown = draft === null ? value : draft;

  useEffect(
    () => () => {
      clearTimeout(send.current);
      clearTimeout(forget.current);
    },
    [],
  );

  function move(direction: string): boolean {
    if (direction !== 'left' && direction !== 'right') return false;
    const wanted = shown + (direction === 'left' ? -step : step);
    // Steps of 0.1 and the like do not add up exactly.
    const next = Math.round(Math.max(min, Math.min(max, wanted)) * 100) / 100;
    setDraft(next);
    clearTimeout(send.current);
    clearTimeout(forget.current);
    send.current = setTimeout(() => onChange(next), SEND_MS);
    forget.current = setTimeout(() => setDraft(null), FORGET_MS);
    return true;
  }

  const filled = (Math.max(min, Math.min(max, shown)) - min) / (max - min);
  return (
    <Card id={id} className="slider" onArrow={move} onFocus={onFocus}>
      <div class="slider__text">
        <b>{title}</b>
        <span>‹ {text(shown)} ›</span>
      </div>
      <div class="slider__track">
        <div class="slider__fill" style={{ transform: `scaleX(${filled})` }} />
      </div>
    </Card>
  );
}
