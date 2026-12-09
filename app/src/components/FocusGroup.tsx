import { FocusContext, useFocusable } from '@noriginmedia/norigin-spatial-navigation';
import type { ComponentChildren } from 'preact';

/** A region that remembers which child had the focus. */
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
