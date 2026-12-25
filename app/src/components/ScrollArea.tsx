import type { ComponentChildren } from 'preact';
import { RevealContext, useReveal } from '../navigation/useReveal';

/**
 * Content that may be taller than its place. The focused card always scrolls into full view: every
 * card inside calls `reveal` on its own, and the function form hands it over for anything else.
 */
export function ScrollArea({
  children,
}: {
  children: ComponentChildren | ((reveal: (node: HTMLElement) => void) => ComponentChildren);
}) {
  const { viewport, reveal, style } = useReveal('y', 24);
  return (
    <div class="scroll" ref={viewport}>
      <div class="scroll__content" style={style}>
        <RevealContext.Provider value={reveal}>
          {typeof children === 'function' ? children(reveal) : children}
        </RevealContext.Provider>
      </div>
    </div>
  );
}
