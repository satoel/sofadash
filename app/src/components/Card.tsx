import { useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { rememberFocus, ScreenContext, useInitialFocus } from '../navigation/Screen';

const HOLD_MS = 700;

interface CardProps {
  /** Unique within its screen. */
  id: string;
  className?: string;
  onPress?: () => void;
  /** OK kept down. With it, `onPress` waits until the key is released. */
  onHold?: () => void;
  onFocus?: (node: HTMLElement) => void;
  onBlur?: () => void;
  children: ComponentChildren;
}

/** Anything that takes the focus and reacts to OK. */
export function Card(props: CardProps) {
  const { id, className = '', onPress, onHold, onFocus, onBlur, children } = props;
  const screen = useContext(ScreenContext).name;
  const [pressed, setPressed] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusKey = `${screen}:${id}`;

  /** True if a press was waiting to become a hold. */
  function cancelHold(): boolean {
    if (holdTimer.current === null) return false;
    clearTimeout(holdTimer.current);
    holdTimer.current = null;
    return true;
  }

  const { ref, focused } = useFocusable<object, HTMLDivElement>({
    focusKey,
    onEnterPress(_props, { pressedKeys }) {
      // A held key repeats: without this, one long press would go through several screens.
      if ((pressedKeys.enter || 0) > 1) return;
      setPressed(true);
      if (onHold) {
        holdTimer.current = setTimeout(() => {
          holdTimer.current = null;
          setPressed(false);
          onHold();
        }, HOLD_MS);
      } else if (onPress) {
        onPress();
      }
    },
    onEnterRelease() {
      setPressed(false);
      // Also gets here when the key went down on another card: then there is no press pending.
      if (cancelHold() && onPress) onPress();
    },
    onFocus(layout) {
      rememberFocus(screen, focusKey);
      if (onFocus) onFocus(layout.node);
    },
    onBlur() {
      setPressed(false);
      cancelHold();
      if (onBlur) onBlur();
    },
  });
  useInitialFocus(focusKey);
  useEffect(() => () => void cancelHold(), []);

  const state = (focused ? ' is-focused' : '') + (pressed ? ' is-pressed' : '');
  return (
    <div ref={ref} role="button" class={`card ${className}${state}`}>
      {children}
    </div>
  );
}
