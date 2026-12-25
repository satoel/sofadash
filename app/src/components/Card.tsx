import { useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { rememberFocus, ScreenContext, useInitialFocus } from '../navigation/Screen';
import { RevealContext } from '../navigation/useReveal';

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
  /** An arrow while focused. True if it was for the card, and the focus has to stay. */
  onArrow?: (direction: string) => boolean;
  children: ComponentChildren;
}

/**
 * Anything that takes the focus and reacts to OK.
 *
 * One with another id is another card: when one shows up among others, Preact may hand it the
 * place of its neighbor, and the navigation would not notice that they are not the same.
 */
export function Card(props: CardProps) {
  return <CardBody key={props.id} {...props} />;
}

function CardBody(props: CardProps) {
  const { id, className = '', onPress, onHold, onFocus, onBlur, onArrow, children } = props;
  const screen = useContext(ScreenContext).name;
  const reveal = useContext(RevealContext);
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
    onArrowPress: (direction) => !(onArrow && onArrow(direction)),
    onEnterRelease() {
      setPressed(false);
      // Also gets here when the key went down on another card: then there is no press pending.
      if (cancelHold() && onPress) onPress();
    },
    onFocus(layout) {
      rememberFocus(screen, focusKey);
      // Inside a ScrollArea, out of sight under the tabs or past the bottom otherwise.
      if (reveal) reveal(layout.node);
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
