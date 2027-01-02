import type { VirtualWindow } from './types';

/** Whether two windows render the same items with the same space. */
export function sameWindow(a: VirtualWindow, b: VirtualWindow): boolean {
  return (
    a.range.start === b.range.start &&
    a.range.end === b.range.end &&
    a.spaceBefore === b.spaceBefore &&
    a.spaceAfter === b.spaceAfter &&
    a.indexes.length === b.indexes.length &&
    a.indexes.every((index, position) => index === b.indexes[position])
  );
}

/** Whether an element has no box: it is detached or in a `display: none` tree, and every size of it reads 0. */
export function hasNoBox(element: Element, height: number): boolean {
  return height === 0 && element.getClientRects().length === 0;
}

/**
 * The scroll padding of the block axis, in px: the area a sticky header covers. The computed value keeps a percentage,
 * which counts from the height of the box.
 */
export function readScrollPadding(element: HTMLElement): { start: number; end: number } {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const read = (name: string): number => {
    const text = style?.getPropertyValue(name) ?? '';
    const value = Number.parseFloat(text);
    if (!Number.isFinite(value)) return 0;
    return text.endsWith('%') ? (value / 100) * element.clientHeight : value;
  };
  return { start: read('scroll-padding-block-start'), end: read('scroll-padding-block-end') };
}

/** The largest offset the element takes. A test without a layout has no content height, and nothing cuts there. */
export function maxScrollTop(element: HTMLElement): number {
  const max = element.scrollHeight - element.clientHeight;
  return max < 0 ? Infinity : max;
}
