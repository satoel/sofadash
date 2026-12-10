import { FocusContext, useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';

/**
 * A region that takes the focus on its first card and, from then on, on the last one that had it.
 * For a menu and the content next to it. It must never be empty.
 */
export function FocusGroup({
  focusKey,
  className,
  children,
}: {
  focusKey: string;
  className: string;
  children: ComponentChildren;
}) {
  const group = useFocusable<object, HTMLDivElement>({ focusKey });
  return (
    <FocusContext.Provider value={group.focusKey}>
      <div ref={group.ref} class={className}>
        {children}
      </div>
    </FocusContext.Provider>
  );
}
