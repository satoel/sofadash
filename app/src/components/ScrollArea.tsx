import type { ComponentChildren } from 'preact';
import { useReveal } from '../navigation/useReveal';

/** Content that may be taller than its place. Its cards have to call `reveal` when focused. */
export function ScrollArea({
  children,
}: {
  children: (reveal: (node: HTMLElement) => void) => ComponentChildren;
}) {
  const { viewport, reveal, style } = useReveal('y', 24);
  return (
    <div class="scroll" ref={viewport}>
      <div class="scroll__content" style={style}>
        {children(reveal)}
      </div>
    </div>
  );
}
