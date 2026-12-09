import { useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';

interface CardProps {
  focusKey: string;
  onPress?: () => void;
  onFocus?: () => void;
  className?: string;
  children: ComponentChildren;
}

export function Card({ focusKey, onPress, onFocus, className = '', children }: CardProps) {
  const { ref, focused } = useFocusable<object, HTMLDivElement>({
    focusKey,
    onEnterPress: onPress,
    onFocus,
  });
  return (
    <div ref={ref} role="button" class={`card ${className}${focused ? ' is-focused' : ''}`}>
      {children}
    </div>
  );
}
