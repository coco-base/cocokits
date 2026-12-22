import type { VirtualWindow, VirtualWindowInput } from './types';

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
