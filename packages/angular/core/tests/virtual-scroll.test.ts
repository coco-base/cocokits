import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createVirtualScroll } from '@cocokits/cdk/virtual-scroll';
import type { InjectVirtualScrollOptions } from '../src/index';
import { must } from './queries';
import { installLayout, VIEWPORT } from './virtual-layout';
import {
  cleanup,
  find,
  indexesIn,
  ITEM,
  itemsOf,
  lengthOf,
  nextFrame,
  REAL,
  render,
  rowAt,
  seen,
  userScroll,
  whenStable,
  windowAt,
} from './virtual-list';

const kinds = [
  { kind: 'fixed', measured: false, size: ITEM },
  { kind: 'measured', measured: true, size: REAL },
];

let removeLayout: () => void = () => undefined;
const useSize = (size: number): void => {
  removeLayout();
  removeLayout = installLayout(() => size);
};

beforeEach(() => {
  useSize(ITEM);
});

afterEach(() => {
  cleanup();
  removeLayout();
  vi.restoreAllMocks();
});

// The cases, their names and their order are the same in the tests of each framework.
describe('injectVirtualScroll', () => {
  it('renders the first window', async () => {
    const { container } = await render();
    expect(seen.windows[0]).toEqual(windowAt(0));
    expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(lengthOf(container)).toBe(1000 * ITEM);
  });

  it('follows a scroll to 3200 and to 6400 (fixed)', async () => {
    const { container } = await render();
    const box = find(container, '.box');
    for (const offset of [3200, 6400]) {
      await userScroll(box, offset);
      expect(box.scrollTop).toBe(offset);
      expect(indexesIn(container)).toEqual(windowAt(offset).indexes);
      expect(lengthOf(container)).toBe(1000 * ITEM);
    }
  });

  it('follows a scroll to 3200 and to 6400 (measured)', async () => {
    useSize(REAL);
    const { container } = await render({ measured: true });
    const box = find(container, '.box');

    // Items 0 to 5 were measured before, so item 157 starts at 3200. Item 156 then grows by 10 px above it.
    await userScroll(box, 3200);
    expect(box.scrollTop).toBe(3210);
    expect(indexesIn(container)).toEqual([156, 157, 158, 159, 160, 161]);
    expect(rowAt(container, 157).getBoundingClientRect().top).toBe(0);

    // Item 313 starts 10 px above 6400, and item 312 grows by 10 px above it.
    await userScroll(box, 6400);
    expect(box.scrollTop).toBe(6410);
    expect(indexesIn(container)).toEqual([312, 313, 314, 315, 316, 317]);
    expect(rowAt(container, 313).getBoundingClientRect().top).toBe(-10);
  });

  it('stays at the end when the items are smaller than their estimate', async () => {
    useSize(10);
    const { container } = await render({ measured: true });
    const box = find(container, '.box');
    seen.binding?.scrollToIndex(999, 'end');
    await whenStable();
    expect(rowAt(container, 999).getBoundingClientRect().bottom).toBe(VIEWPORT);

    await userScroll(box, 0);
    await userScroll(box, box.scrollHeight);
    expect(rowAt(container, 999).getBoundingClientRect().bottom).toBe(VIEWPORT);
  });

  it('follows a scroll in a test without a layout', async () => {
    removeLayout();
    const { container } = await render();
    const box = find(container, '.box');
    Object.defineProperty(box, 'clientHeight', { value: VIEWPORT });
    await userScroll(box, 3200);
    expect(box.scrollTop).toBe(3200);
    expect(indexesIn(container)).toEqual(windowAt(3200).indexes);
  });

  it('has the default overscan of the cdk', async () => {
    await render({ extra: { overscan: undefined } });
    const cdk = createVirtualScroll({
      getScrollElement: () => null,
      getCount: () => 1000,
      itemSize: ITEM,
      initialViewportSize: VIEWPORT,
      onWindowChange: () => undefined,
    });
    expect(seen.windows[0]).toEqual(cdk.renderedWindow());
    expect(seen.windows[0]?.range).toEqual({ start: 0, end: 8 });
    cdk.destroy();
  });

  it('follows a count that grows, also when the template does not read the count', async () => {
    const { container, rerender } = await render({ items: itemsOf(50) });
    await rerender({ items: itemsOf(100) });
    expect(lengthOf(container)).toBe(100 * ITEM);
    // The template reads the items, and no row reads this count.
    const count = signal(100);
    await rerender({ items: itemsOf(200), extra: { getCount: () => count() } });
    expect(lengthOf(container)).toBe(100 * ITEM);
    count.set(150);
    await whenStable();
    expect(lengthOf(container)).toBe(150 * ITEM);
  });

  for (const { kind, measured, size } of kinds) {
    it(`renders no item that is gone when the count shrinks to 3 (${kind})`, async () => {
      useSize(size);
      const { container, rerender } = await render({ measured });
      await rerender({ measured, items: itemsOf(3, 'New') });
      expect(find(container, '.items').textContent).toBe('New 0New 1New 2');

      await rerender({ measured });
      await userScroll(find(container, '.box'), 6400);
      await rerender({ measured, items: itemsOf(3, 'New') });
      expect(find(container, '.items').textContent).toBe('New 0New 1New 2');
      expect(lengthOf(container)).toBe(3 * size);
    });
  }

  for (const { kind, measured, size } of kinds) {
    it(`keeps the place near the end when items are added above (${kind})`, async () => {
      useSize(size);
      const old = itemsOf(100, 'Old');
      const items = [...itemsOf(20, 'New'), ...old];
      const keyOf = (list: typeof old) => ({ getKey: (index: number) => must(list[index]).name });
      const { container, rerender } = await render({ measured, items: old, extra: keyOf(old) });
      const box = find(container, '.box');
      await userScroll(box, box.scrollHeight);
      await userScroll(box, box.scrollHeight - VIEWPORT - 30);
      const { top } = rowAt(container, 97).getBoundingClientRect();
      await rerender({ measured, items, extra: keyOf(items) });
      expect(rowAt(container, 117).textContent).toBe('Old 97');
      expect(rowAt(container, 117).getBoundingClientRect().top).toBe(top);
    });
  }

  for (const { kind, measured, size } of kinds) {
    it(`stays at the top when a list that fits its box gets longer, and can go to the end (${kind})`, async () => {
      useSize(size);
      const { container, rerender } = await render({ measured, items: itemsOf(2) });
      const box = find(container, '.box');
      await rerender({ measured, items: itemsOf(22) });
      expect(box.scrollTop).toBe(0);
      seen.binding?.scrollToIndex(21, 'end');
      await whenStable();
      expect(rowAt(container, 21).getBoundingClientRect().bottom).toBe(VIEWPORT);
    });
  }

  it('keeps a kept index rendered', async () => {
    const { container } = await render({ extra: { getKeptIndexes: () => [2] } });
    await userScroll(find(container, '.box'), 6400);
    expect(indexesIn(container)).toEqual([2, ...windowAt(6400).indexes]);
    expect(lengthOf(container)).toBe(1000 * ITEM);
  });

  it('keeps the element and the focus of a kept item that leaves the window', async () => {
    const { container } = await render({ extra: { getKeptIndexes: () => [2] } });
    const row = rowAt(container, 2);
    row.focus();
    seen.binding?.scrollToIndex(500, 'start');
    await whenStable();
    expect(indexesIn(container)).toEqual([2, ...windowAt(500 * ITEM).indexes]);
    expect(rowAt(container, 2)).toBe(row);
    expect(document.activeElement).toBe(row);
  });

  it('uses an option that comes later', async () => {
    const onEndReached = vi.fn();
    const items = itemsOf(3);
    const { container, rerender } = await render({ items });
    await rerender({ items, extra: { onEndReached } });
    await rerender({ items: itemsOf(4), extra: { onEndReached } });
    expect(onEndReached).toHaveBeenCalledTimes(1);

    await rerender({ extra: { getKeptIndexes: () => [500] } });
    expect(indexesIn(container)).toContain(500);

    const getKey = vi.fn((index: number) => `key ${String(index)}`);
    await rerender({ extra: { getKey } });
    expect(getKey).toHaveBeenCalled();
  });

  it('uses an items element that comes later', async () => {
    const { container, rerender } = await render({ header: true, extra: { getItemsElement: undefined } });
    const getItemsElement = () => find(container, '.items');
    await rerender({ header: true, extra: { getItemsElement } });
    expect(find(container, '.box').scrollTop).toBe(0);
    seen.binding?.scrollToIndex(500, 'start');
    await whenStable();
    expect(rowAt(container, 500).getBoundingClientRect().top).toBe(0);
  });

  it('reads an inline estimate function over new data', async () => {
    const list = (items = itemsOf(50)) => ({
      measured: true,
      items,
      extra: { estimatedItemSize: (index: number) => must(items[index]).size },
    });
    const { container, rerender } = await render(list());
    expect(lengthOf(container)).toBe(50 * ITEM);
    await rerender(list(itemsOf(1000)));
    expect(lengthOf(container)).toBe(1000 * ITEM);
    await rerender(list(itemsOf(1000, 'New', 40)));
    expect(lengthOf(container)).toBeGreaterThan(990 * 40);
  });

  for (const { kind, measured, size } of kinds) {
    it(`stays at the first window while it is mounted hidden, and measures when it shows (${kind})`, async () => {
      useSize(size);
      const onEndReached = vi.fn();
      const { container, rerender } = await render({ measured, hidden: true, extra: { onEndReached } });
      expect(indexesIn(container)).toEqual(windowAt(0).indexes);
      await rerender({ measured, extra: { onEndReached } });
      expect(rowAt(container, 3).getBoundingClientRect().top).toBe(3 * size);
      expect(indexesIn(container)).toEqual(measured ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5]);
      expect(onEndReached).not.toHaveBeenCalled();
    });

    it(`is at the same place after it was hidden (${kind})`, async () => {
      useSize(size);
      const onEndReached = vi.fn();
      const { container, rerender } = await render({ measured, extra: { onEndReached } });
      const box = find(container, '.box');
      await userScroll(box, 3200);
      const before = { top: box.scrollTop, indexes: indexesIn(container) };

      await rerender({ measured, hidden: true, extra: { onEndReached } });
      // A browser may drop the offset of an element without a box.
      await userScroll(box, 0);
      expect(indexesIn(container)).toEqual(before.indexes);

      await rerender({ measured, extra: { onEndReached } });
      expect({ top: box.scrollTop, indexes: indexesIn(container) }).toEqual(before);
      expect(onEndReached).not.toHaveBeenCalled();
    });
  }

  it('reads nothing after unmount', async () => {
    const count = signal(1000);
    const getCount = vi.fn(() => count());
    const { container, unmount } = await render({ extra: { getCount } });
    const box = find(container, '.box');
    const { binding } = seen;
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('none');
    unmount();
    document.body.append(box);
    getCount.mockClear();
    count.set(1005);
    await userScroll(box, 3200);
    binding?.scrollToIndex(500, 'start');
    await nextFrame();
    box.remove();
    expect(getCount).not.toHaveBeenCalled();
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('');
  });

  it('accepts the fixed and the measured options and refuses both sizes together', () => {
    const base = { getScrollElement: () => null, getCount: () => 0 };
    const measured = { ...base, estimatedItemSize: 32, getRenderedItems: () => [] };
    expectTypeOf({ ...base, itemSize: 32 }).toExtend<InjectVirtualScrollOptions>();
    expectTypeOf(measured).toExtend<InjectVirtualScrollOptions>();
    expectTypeOf({ ...measured, itemSize: 32 }).not.toExtend<InjectVirtualScrollOptions>();
    expectTypeOf({ ...base, estimatedItemSize: 32 }).not.toExtend<InjectVirtualScrollOptions>();
  });
});
