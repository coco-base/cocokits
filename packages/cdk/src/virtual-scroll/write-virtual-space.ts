import type { VirtualWindow } from './types';

/**
 * Writes the space of a window as the inline block padding of the items element.
 * The scroll element then has the length of the whole list.
 *
 * @remarks
 * Use it on an items element that has no padding of its own; put a theme's padding on an element around it.
 * A table row group takes no padding (CSS 2.1), so a table renders spacer rows instead.
 * Call it in the browser after each window change.
 *
 * @param itemsElement - The element that holds the rendered items.
 * @param rendered - The window whose `spaceBefore` and `spaceAfter` to write.
 * @example
 * const items = document.querySelector<HTMLElement>('.items')!;
 * writeVirtualSpace(items, scroll.renderedWindow());
 */
export function writeVirtualSpace(itemsElement: HTMLElement, rendered: VirtualWindow): void {
  itemsElement.style.setProperty('padding-block-start', `${String(rendered.spaceBefore)}px`);
  itemsElement.style.setProperty('padding-block-end', `${String(rendered.spaceAfter)}px`);
}
