import { describe, expect, it, vi } from 'vitest';
import { cutVirtualWindow, resolveVirtualWindow } from '../index';
import type { VirtualRange, VirtualWindow } from '../index';

const SIZE = 32;
const fixed = () => SIZE;

/** `spaceBefore + sizes of the indexes + spaceAfter` for the sizes given. */
function layoutTotal(rendered: VirtualWindow, getItemSize: (index: number) => number): number {
  return (
    rendered.spaceBefore + rendered.indexes.reduce((sum, index) => sum + getItemSize(index), 0) + rendered.spaceAfter
  );
}

describe('resolveVirtualWindow', () => {
  const base = { getItemSize: fixed, viewportSize: 240, overscan: 3 };

  it.each([
    { name: 'offset 0', count: 10_000, scrollOffset: 0, range: { start: 0, end: 11 } },
    { name: 'offset 3200', count: 10_000, scrollOffset: 3200, range: { start: 97, end: 111 } },
    { name: 'the end', count: 10_000, scrollOffset: 10_000 * SIZE - 240, range: { start: 9989, end: 10_000 } },
    { name: 'past the end', count: 10_000, scrollOffset: 10_000 * SIZE + 500, range: { start: 9996, end: 10_000 } },
    { name: 'a negative offset', count: 100, scrollOffset: -50, range: { start: 0, end: 9 } },
    { name: 'five items that all fit', count: 5, scrollOffset: 0, range: { start: 0, end: 5 } },
    { name: 'no items', count: 0, scrollOffset: 0, range: { start: 0, end: 0 } },
  ])('gives the range, the indexes and the spaces for $name', ({ count, scrollOffset, range }) => {
    const rendered = resolveVirtualWindow({ ...base, count, scrollOffset });
    expect(rendered.range).toEqual(range);
    expect(rendered.indexes).toEqual(Array.from({ length: range.end - range.start }, (_, i) => range.start + i));
    expect(rendered.spaceBefore).toBe(range.start * SIZE);
    expect(rendered.spaceAfter).toBe((count - range.end) * SIZE);
    expect(layoutTotal(rendered, fixed)).toBe(count * SIZE);
  });

  it('uses the overscan and the initial viewport size of 0 for a server render', () => {
    const rendered = resolveVirtualWindow({ ...base, count: 100, scrollOffset: 0, viewportSize: 0 });
    expect(rendered.range).toEqual({ start: 0, end: 4 });
  });

  it('adds up item sizes that differ', () => {
    const size = (index: number) => 10 + (index % 3) * 10;
    const rendered = resolveVirtualWindow({ ...base, count: 90, scrollOffset: 600, getItemSize: size });
    expect(layoutTotal(rendered, size)).toBe(Array.from({ length: 90 }, (_, i) => size(i)).reduce((a, b) => a + b));
    expect(rendered.indexes).toEqual(
      Array.from({ length: rendered.range.end - rendered.range.start }, (_, i) => rendered.range.start + i),
    );
  });

  describe('kept indexes', () => {
    const run = (keep: readonly number[], scrollOffset = 0, count = 10_000) => {
      const getKeptIndexes = vi.fn<(range: VirtualRange) => readonly number[]>(() => keep);
      const rendered = resolveVirtualWindow({ ...base, count, scrollOffset, getKeptIndexes });
      return { rendered, getKeptIndexes };
    };

    it.each([
      { name: 'after the range', keep: [5000], scrollOffset: 0, indexes: (r: VirtualRange) => [...range(r), 5000] },
      { name: 'before the range', keep: [3], scrollOffset: 3200, indexes: (r: VirtualRange) => [3, ...range(r)] },
      { name: 'inside the range', keep: [100], scrollOffset: 3200, indexes: (r: VirtualRange) => range(r) },
      {
        name: 'on both sides, unsorted and twice',
        keep: [9000, 3, 9000, 50],
        scrollOffset: 3200,
        indexes: (r: VirtualRange) => [3, 50, ...range(r), 9000],
      },
    ])('keeps an index $name in order, and the space still adds up', ({ keep, scrollOffset, indexes }) => {
      const { rendered } = run(keep, scrollOffset);
      expect(rendered.indexes).toEqual(indexes(rendered.range));
      expect(layoutTotal(rendered, fixed)).toBe(10_000 * SIZE);
    });

    it('takes the size of a kept index out of the space on its side', () => {
      const { rendered } = run([5000]);
      expect(rendered.spaceBefore).toBe(0);
      expect(rendered.spaceAfter).toBe((10_000 - 11 - 1) * SIZE);
    });

    it.each([-1, 10_000, 1.5, Number.NaN])('ignores the index %s outside [0, count)', (stale) => {
      const { rendered } = run([stale]);
      expect(rendered.indexes).toEqual(range(rendered.range));
      expect(layoutTotal(rendered, fixed)).toBe(10_000 * SIZE);
    });

    it.each([0, 3200])('calls the getter once with the range it reports, at offset %s', (scrollOffset) => {
      const { rendered, getKeptIndexes } = run([], scrollOffset);
      expect(getKeptIndexes).toHaveBeenCalledTimes(1);
      expect(getKeptIndexes).toHaveBeenCalledWith(rendered.range);
    });

    it('keeps the index the getter derives from the range', () => {
      const getKeptIndexes = (r: VirtualRange) => [r.start - 1];
      const rendered = resolveVirtualWindow({ ...base, count: 10_000, scrollOffset: 3200, getKeptIndexes });
      expect(rendered.indexes[0]).toBe(96);
      expect(layoutTotal(rendered, fixed)).toBe(10_000 * SIZE);
    });
  });
});

describe('cutVirtualWindow', () => {
  const size = (index: number) => 20 + (index % 3) * 10;
  const at = (scrollOffset: number, keep: readonly number[] = []) =>
    resolveVirtualWindow({
      count: 1000,
      getItemSize: size,
      scrollOffset,
      viewportSize: 240,
      overscan: 3,
      getKeptIndexes: () => keep,
    });
  const total = (count: number) => Array.from({ length: count }, (_, index) => size(index)).reduce((a, b) => a + b, 0);

  it.each([
    { name: 'inside the window at the top', scrollOffset: 0, keep: [], count: 3 },
    { name: 'inside the window further down', scrollOffset: 3000, keep: [5], count: 102 },
    { name: 'before the window', scrollOffset: 9000, keep: [5], count: 40 },
    { name: 'before a kept index only', scrollOffset: 0, keep: [500, 900], count: 600 },
  ])('gives no index the list no longer has, and the spaces fit: a count $name', ({ scrollOffset, keep, count }) => {
    const rendered = cutVirtualWindow(at(scrollOffset, keep), count);
    expect(rendered.indexes.length).toBeGreaterThan(0);
    expect(rendered.indexes.every((index) => index < count)).toBe(true);
    expect(rendered.range.end).toBeLessThanOrEqual(count);
    expect(layoutTotal(rendered, size)).toBe(total(count));
  });

  it('gives an empty window for an empty list', () => {
    expect(cutVirtualWindow(at(3000), 0)).toEqual({
      indexes: [],
      range: { start: 0, end: 0 },
      spaceBefore: 0,
      spaceAfter: 0,
    });
  });

  it.each([1000, 2000, 500])('gives the same object when the list still has every index, count %s', (count) => {
    const rendered = at(0);
    expect(cutVirtualWindow(rendered, count)).toBe(rendered);
  });
});

function range(r: VirtualRange): number[] {
  return Array.from({ length: r.end - r.start }, (_, i) => r.start + i);
}
