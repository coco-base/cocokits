// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createVirtualScroll } from '@cocokits/cdk/virtual-scroll';
import type { UseVirtualScrollOptions } from '../src/index';
import { must } from './helpers';
import { installLayout, VIEWPORT } from './virtual-layout';
import {
  find,
  indexesIn,
  ITEM,
  itemsOf,
  lengthOf,
  List,
  nextFrame,
  REAL,
  rowAt,
  seen,
  userScroll,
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
  seen.binding = undefined;
  seen.windows = [];
  vi.restoreAllMocks();
});

// The cases, their names and their order are the same in the tests of each framework.
describe('useVirtualScroll', () => {
  it('renders the first window', () => {
    const { container } = render(<List />);
    expect(seen.windows[0]).toEqual(windowAt(0));
    expect(indexesIn(container)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(lengthOf(container)).toBe(1000 * ITEM);
  });

  it('follows a scroll to 3200 and to 6400 (fixed)', async () => {
    const { container } = render(<List />);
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
    const { container } = render(<List measured />);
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
    const { container } = render(<List measured />);
    const box = find(container, '.box');
    act(() => {
      seen.binding?.scrollToIndex(999, 'end');
    });
    expect(rowAt(container, 999).getBoundingClientRect().bottom).toBe(VIEWPORT);

    await userScroll(box, 0);
    await userScroll(box, box.scrollHeight);
    expect(rowAt(container, 999).getBoundingClientRect().bottom).toBe(VIEWPORT);
  });

  it('follows a scroll in a test without a layout', async () => {
    removeLayout();
    const { container } = render(<List />);
    const box = find(container, '.box');
    Object.defineProperty(box, 'clientHeight', { value: VIEWPORT });
    await userScroll(box, 3200);
    expect(box.scrollTop).toBe(3200);
    expect(indexesIn(container)).toEqual(windowAt(3200).indexes);
  });

  it('has the default overscan of the cdk', () => {
    render(<List overscan={undefined} />);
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

  it('follows a count that grows, also when the template does not read the count', () => {
    // Here a new count always comes with a render, so there is no step without one.
    const { container, rerender } = render(<List items={itemsOf(50)} />);
    expect(lengthOf(container)).toBe(50 * ITEM);
    rerender(<List items={itemsOf(100)} />);
    expect(lengthOf(container)).toBe(100 * ITEM);
  });

  for (const { kind, measured, size } of kinds) {
    it(`renders no item that is gone when the count shrinks to 3 (${kind})`, async () => {
      useSize(size);
      const { container, rerender } = render(<List measured={measured} />);
      rerender(<List measured={measured} items={itemsOf(3, 'New')} />);
      expect(find(container, '.items').textContent).toBe('New 0New 1New 2');

      rerender(<List measured={measured} />);
      await userScroll(find(container, '.box'), 6400);
      rerender(<List measured={measured} items={itemsOf(3, 'New')} />);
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
      const { container, rerender } = render(<List measured={measured} items={old} extra={keyOf(old)} />);
      const box = find(container, '.box');
      await userScroll(box, box.scrollHeight);
      await userScroll(box, box.scrollHeight - VIEWPORT - 30);
      const { top } = rowAt(container, 97).getBoundingClientRect();
      rerender(<List measured={measured} items={items} extra={keyOf(items)} />);
      expect(rowAt(container, 117).textContent).toBe('Old 97');
      expect(rowAt(container, 117).getBoundingClientRect().top).toBe(top);
    });
  }

  for (const { kind, measured, size } of kinds) {
    it(`stays at the top when a list that fits its box gets longer, and can go to the end (${kind})`, () => {
      useSize(size);
      const { container, rerender } = render(<List measured={measured} items={itemsOf(2)} />);
      const box = find(container, '.box');
      rerender(<List measured={measured} items={itemsOf(22)} />);
      expect(box.scrollTop).toBe(0);
      act(() => {
        seen.binding?.scrollToIndex(21, 'end');
      });
      expect(rowAt(container, 21).getBoundingClientRect().bottom).toBe(VIEWPORT);
    });
  }

  it('keeps a kept index rendered', async () => {
    const { container } = render(<List extra={{ getKeptIndexes: () => [2] }} />);
    await userScroll(find(container, '.box'), 6400);
    expect(indexesIn(container)).toEqual([2, ...windowAt(6400).indexes]);
    expect(lengthOf(container)).toBe(1000 * ITEM);
  });

  it('keeps the element and the focus of a kept item that leaves the window', () => {
    const { container } = render(<List extra={{ getKeptIndexes: () => [2] }} />);
    const row = rowAt(container, 2);
    row.focus();
    act(() => {
      seen.binding?.scrollToIndex(500, 'start');
    });
    expect(indexesIn(container)).toEqual([2, ...windowAt(500 * ITEM).indexes]);
    expect(rowAt(container, 2)).toBe(row);
    expect(document.activeElement).toBe(row);
  });

  it('uses an option that comes later', () => {
    const onEndReached = vi.fn();
    const items = itemsOf(3);
    const { container, rerender } = render(<List items={items} />);
    rerender(<List items={items} extra={{ onEndReached }} />);
    rerender(<List items={itemsOf(4)} extra={{ onEndReached }} />);
    expect(onEndReached).toHaveBeenCalledTimes(1);

    rerender(<List extra={{ getKeptIndexes: () => [500] }} />);
    expect(indexesIn(container)).toContain(500);

    const getKey = vi.fn((index: number) => `key ${String(index)}`);
    rerender(<List extra={{ getKey }} />);
    expect(getKey).toHaveBeenCalled();
  });

  it('uses an items element that comes later', () => {
    const { container, rerender } = render(<List header extra={{ getItemsElement: undefined }} />);
    const getItemsElement = () => find(container, '.items');
    rerender(<List header extra={{ getItemsElement }} />);
    expect(find(container, '.box').scrollTop).toBe(0);
    act(() => {
      seen.binding?.scrollToIndex(500, 'start');
    });
    expect(rowAt(container, 500).getBoundingClientRect().top).toBe(0);
  });

  it('reads an inline estimate function over new data', () => {
    const list = (items = itemsOf(50)) => (
      <List measured items={items} extra={{ estimatedItemSize: (index: number) => must(items[index]).size }} />
    );
    const { container, rerender } = render(list());
    expect(lengthOf(container)).toBe(50 * ITEM);
    rerender(list(itemsOf(1000)));
    expect(lengthOf(container)).toBe(1000 * ITEM);
    rerender(list(itemsOf(1000, 'New', 40)));
    expect(lengthOf(container)).toBeGreaterThan(990 * 40);
  });

  for (const { kind, measured, size } of kinds) {
    it(`stays at the first window while it is mounted hidden, and measures when it shows (${kind})`, () => {
      useSize(size);
      const onEndReached = vi.fn();
      const list = (hidden: boolean) => <List measured={measured} hidden={hidden} extra={{ onEndReached }} />;
      const { container, rerender } = render(list(true));
      expect(indexesIn(container)).toEqual(windowAt(0).indexes);
      rerender(list(false));
      expect(rowAt(container, 3).getBoundingClientRect().top).toBe(3 * size);
      expect(indexesIn(container)).toEqual(measured ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5]);
      expect(onEndReached).not.toHaveBeenCalled();
    });

    it(`is at the same place after it was hidden (${kind})`, async () => {
      useSize(size);
      const onEndReached = vi.fn();
      const list = (hidden: boolean) => <List measured={measured} hidden={hidden} extra={{ onEndReached }} />;
      const { container, rerender } = render(list(false));
      const box = find(container, '.box');
      await userScroll(box, 3200);
      const before = { top: box.scrollTop, indexes: indexesIn(container) };

      rerender(list(true));
      // A browser may drop the offset of an element without a box.
      await userScroll(box, 0);
      expect(indexesIn(container)).toEqual(before.indexes);

      rerender(list(false));
      expect({ top: box.scrollTop, indexes: indexesIn(container) }).toEqual(before);
      expect(onEndReached).not.toHaveBeenCalled();
    });
  }

  it('reads nothing after unmount', async () => {
    const getCount = vi.fn(() => 1000);
    const { container, unmount } = render(<List extra={{ getCount }} />);
    const box = find(container, '.box');
    const { binding } = seen;
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('none');
    unmount();
    document.body.append(box);
    getCount.mockClear();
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
    expectTypeOf({ ...base, itemSize: 32 }).toExtend<UseVirtualScrollOptions>();
    expectTypeOf(measured).toExtend<UseVirtualScrollOptions>();
    expectTypeOf({ ...measured, itemSize: 32 }).not.toExtend<UseVirtualScrollOptions>();
    expectTypeOf({ ...base, estimatedItemSize: 32 }).not.toExtend<UseVirtualScrollOptions>();
  });
});
