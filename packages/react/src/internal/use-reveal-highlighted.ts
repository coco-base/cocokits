'use client';

import { useRef, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/**
 * Scrolls the highlighted option of a list into view at the nearest edge, after a key move or an open. An open waits
 * until the list is placed: before that the list does not know its room, and it would get shorter after the scroll.
 *
 * @param contentRef - The list element.
 * @param revealTick - Goes up for each request to scroll; `0` before the first.
 * @param isPlaced - Whether the list has its place and its room.
 */
export function useRevealHighlighted(
  contentRef: RefObject<HTMLElement | null>,
  revealTick: number,
  isPlaced: boolean,
): void {
  const revealed = useRef(0);
  useIsomorphicLayoutEffect(() => {
    if (!isPlaced || revealTick === revealed.current) return;
    revealed.current = revealTick;
    contentRef.current?.querySelector('[data-highlighted]')?.scrollIntoView({ block: 'nearest' });
  }, [contentRef, revealTick, isPlaced]);
}
