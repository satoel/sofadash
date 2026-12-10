import { useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Room for a focused card's scale and shadow. The viewports' padding in CSS matches it. */
const MARGIN = 24;

/**
 * Scrolls a strip of cards inside a clipped viewport so that the focused one is in full view.
 * With a transform: it is the only kind of movement the TV animates smoothly.
 */
export function useReveal(axis: 'x' | 'y') {
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  const lastCard = useRef<HTMLElement | null>(null);

  function reveal(card: HTMLElement): void {
    lastCard.current = card;
    if (!viewport.current || !viewport.current.contains(card)) return;
    const isX = axis === 'x';
    const size = isX ? viewport.current.offsetWidth : viewport.current.offsetHeight;
    const start = (isX ? card.offsetLeft : card.offsetTop) - MARGIN;
    const end = start + (isX ? card.offsetWidth : card.offsetHeight) + 2 * MARGIN;
    setOffset((old) => Math.max(0, Math.min(start, Math.max(old, end - size))));
  }

  // Cards that arrive late, or an input that grows, push the focused one around.
  useLayoutEffect(() => {
    if (lastCard.current) reveal(lastCard.current);
  });

  return { viewport, reveal, style: { transform: `translate${axis.toUpperCase()}(${-offset}px)` } };
}
