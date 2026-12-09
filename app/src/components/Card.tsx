import { useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';
import { useContext, useState } from 'preact/hooks';
import { rememberFocus, ScreenContext, useInitialFocus } from '../navigation/Screen';

interface CardProps {
  /** Unique within its screen. */
  id: string;
  className?: string;
  onPress?: () => void;
  onFocus?: (node: HTMLElement) => void;
  onBlur?: () => void;
  children: ComponentChildren;
}

/** Anything that takes the focus and reacts to OK. */
export function Card({ id, className = '', onPress, onFocus, onBlur, children }: CardProps) {
  const screen = useContext(ScreenContext).name;
  const [pressed, setPressed] = useState(false);
  const focusKey = `${screen}:${id}`;
  const { ref, focused } = useFocusable<object, HTMLDivElement>({
    focusKey,
    onEnterPress(_props, { pressedKeys }) {
      // A held key repeats: without this, one long press would go through several screens.
      if ((pressedKeys.enter || 0) > 1) return;
      setPressed(true);
      if (onPress) onPress();
    },
    onEnterRelease: () => setPressed(false),
    onFocus(layout) {
      rememberFocus(screen, focusKey);
      if (onFocus) onFocus(layout.node);
    },
    onBlur() {
      setPressed(false);
      if (onBlur) onBlur();
    },
  });
  useInitialFocus(focusKey);
  const state = (focused ? ' is-focused' : '') + (pressed ? ' is-pressed' : '');
  return (
    <div ref={ref} role="button" class={`card ${className}${state}`}>
      {children}
    </div>
  );
}
