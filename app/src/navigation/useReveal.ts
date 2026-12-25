import { createContext } from 'preact';
import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** The `reveal` of the scrolling area around a card, which every card calls when focused. */
export const RevealContext = createContext<((node: HTMLElement) => void) | null>(null);

/**
 * Scrolls a strip of cards inside a clipped viewport so that the focused one is in full view.
 * With a transform: it is the only kind of movement the TV animates smoothly.
 * The margin is the room for a focused card's scale, and matches the viewport's padding in CSS.
 */
export function useReveal(axis: 'x' | 'y', margin: number) {
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  const lastCard = useRef<HTMLElement | null>(null);

  // The same function on every render, so that the cards that get it through RevealContext stay put.
  const reveal = useCallback((card: HTMLElement): void => {
    lastCard.current = card;
    if (!viewport.current || !viewport.current.contains(card)) return;
    const isX = axis === 'x';
    const size = isX ? viewport.current.offsetWidth : viewport.current.offsetHeight;
    const start = (isX ? card.offsetLeft : card.offsetTop) - margin;
    const end = start + (isX ? card.offsetWidth : card.offsetHeight) + 2 * margin;
    setOffset((old) => Math.max(0, Math.min(start, Math.max(old, end - size))));
  }, []);

  // Cards that arrive late, or an input that grows, push the focused one around.
  useLayoutEffect(() => {
    if (lastCard.current) reveal(lastCard.current);
  });

  return { viewport, reveal, style: { transform: `translate${axis.toUpperCase()}(${-offset}px)` } };
}
