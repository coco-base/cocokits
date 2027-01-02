import { watch, type Ref } from 'vue';

/**
 * Scrolls the highlighted option of a list into view at the nearest edge, after a key move or an open. An open waits
 * until the list is placed: before that the list does not know its room, and it would get shorter after the scroll.
 *
 * @param contentElement - The list element; `null` while it is not rendered.
 * @param reveal - Goes up for each request to scroll; `0` before the first.
 * @param placement - Where the list is placed; `null` before that.
 */
export function useRevealHighlighted(
  contentElement: Readonly<Ref<HTMLElement | null>>,
  reveal: Readonly<Ref<number>>,
  placement: Readonly<Ref<object | null>>,
): void {
  let revealed = 0;
  watch(
    [reveal, contentElement, placement],
    ([tick, content, placed]) => {
      if (tick === revealed || !content || !placed) return;
      revealed = tick;
      content.querySelector('[data-highlighted]')?.scrollIntoView({ block: 'nearest' });
    },
    { flush: 'post' },
  );
}
