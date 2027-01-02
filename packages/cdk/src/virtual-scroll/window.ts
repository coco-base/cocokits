import type { VirtualWindow, VirtualWindowInput } from './types';

/** What each window was worked out from, so that it can be worked out again for another count. */
const inputs = new WeakMap<VirtualWindow, VirtualWindowInput>();

/** Σ sizes of the items in `[from, to)`. */
function sizeBetween(getItemSize: (index: number) => number, from: number, to: number): number {
  let total = 0;
  for (let index = from; index < to; index += 1) total += getItemSize(index);
  return total;
}

/**
 * Works out which items to render for a scroll offset and a viewport size.
 * It touches no DOM, so a server render and a test can call it.
 *
 * @remarks
 * The window holds every item that touches the viewport plus `overscan` items on each side, clamped to
 * `[0, count)`. Each kept index outside that range is added. A kept index sits next to the range, before it when
 * it is smaller and after it when it is larger. Its size is taken out of the space on its side, so
 * `spaceBefore + sizes of indexes + spaceAfter` always equals the total size. A kept index outside `[0, count)` is
 * ignored. The cost grows with `count`, because it adds the item sizes.
 *
 * @param input - The count, the item sizes, the scroll offset, the viewport size, the overscan and the kept indexes.
 * @returns The indexes to render, their range and the space before and after them.
 * @example
 * const rendered = resolveVirtualWindow({
 *   count: 10_000,
 *   getItemSize: () => 32,
 *   scrollOffset: 3200,
 *   viewportSize: 240,
 *   overscan: 3,
 * });
 * // rendered.range is { start: 97, end: 111 }
 */
export function resolveVirtualWindow(input: VirtualWindowInput): VirtualWindow {
  const rendered = resolve(input);
  inputs.set(rendered, input);
  return rendered;
}

/** The window of the same place and the same sizes for another count. */
export function resolveAgain(rendered: VirtualWindow, count: number): VirtualWindow {
  const input = inputs.get(rendered);
  return input ? resolveVirtualWindow({ ...input, count }) : rendered;
}

/**
 * Gives a window that holds no index the list no longer has. A list that got shorter renders once before the next
 * `update()`, and that render must not read an item that is gone.
 *
 * @remarks
 * When the list still has every index of the window, it returns the same object.
 *
 * @internal
 * @param rendered - A window of {@link resolveVirtualWindow} or of a virtual scroll.
 * @param count - The number of items the list has now.
 * @returns The window to render now.
 * @example
 * const safe = cutVirtualWindow(scroll.renderedWindow(), items.length);
 */
export function cutVirtualWindow(rendered: VirtualWindow, count: number): VirtualWindow {
  return rendered.indexes.every((index) => index < count) ? rendered : resolveAgain(rendered, count);
}

function resolve(input: VirtualWindowInput): VirtualWindow {
  const { count, getItemSize, scrollOffset, viewportSize, overscan, getKeptIndexes } = input;
  if (!(count > 0)) return { indexes: [], range: { start: 0, end: 0 }, spaceBefore: 0, spaceAfter: 0 };

  const viewportEnd = scrollOffset + viewportSize;
  let first = -1;
  let last = -1;
  let top = 0;
  for (let index = 0; index < count; index += 1) {
    if (first >= 0 && top >= viewportEnd) break;
    const bottom = top + getItemSize(index);
    if (first < 0 && bottom > scrollOffset) first = index;
    if (top < viewportEnd) last = index;
    top = bottom;
  }
  if (first < 0) first = count - 1;
  const end = Math.min(count, Math.max(first, last) + 1 + Math.max(0, overscan));
  const start = Math.max(0, first - Math.max(0, overscan));
  const range = { start, end };

  const kept = [...new Set(getKeptIndexes?.(range) ?? [])]
    .filter((index) => Number.isInteger(index) && index >= 0 && index < count && (index < start || index >= end))
    .sort((a, b) => a - b);
  const before = kept.filter((index) => index < start);
  const after = kept.filter((index) => index >= end);
  const rangeIndexes = Array.from({ length: end - start }, (_, offset) => start + offset);

  const spaceBefore = sizeBetween(getItemSize, 0, start) - before.reduce((sum, index) => sum + getItemSize(index), 0);
  const spaceAfter = sizeBetween(getItemSize, end, count) - after.reduce((sum, index) => sum + getItemSize(index), 0);
  return { indexes: [...before, ...rangeIndexes, ...after], range, spaceBefore, spaceAfter };
}
