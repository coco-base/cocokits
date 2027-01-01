// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVirtualScroll } from '../index';
import type { VirtualWindow } from '../index';
import { Harness, stubResizeObserver } from './harness';

const harnesses: Harness[] = [];
let observer: ReturnType<typeof stubResizeObserver>;

beforeEach(() => {
  observer = stubResizeObserver();
});

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
  observer.restore();
});

const kinds = [
  { name: 'fixed', sizes: { itemSize: 64 } },
  { name: 'measured', sizes: { estimatedItemSize: 32, real: () => 64 } },
];

function make(options: ConstructorParameters<typeof Harness>[0]): Harness {
  const harness = new Harness(options);
  harnesses.push(harness);
  return harness;
}

function hide(h: Harness): void {
  h.hide();
  observer.resize(h.scroll);
  h.settle();
}

function show(h: Harness): void {
  h.show();
  observer.resize(h.scroll);
  h.settle();
}

describe.each(kinds)('a list without a box, $name sizes', ({ sizes }) => {
  it('mounted hidden: keeps the first window, then measures when it shows', () => {
    const h = make({ count: 1000, hidden: true, initialViewportSize: 240, ...sizes });
    const first = h.vs.renderedWindow();
    h.settle();
    h.settle();
    expect(h.vs.renderedWindow()).toEqual(first);
    expect(h.windows).toHaveLength(0);
    expect(h.endReached).toBe(0);
    show(h);
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 7 });
  });

  it('visible, hidden, shown: is at the same place with the same window', () => {
    const h = make({ count: 1000, ...sizes });
    h.scrollTo(6400);
    h.settle();
    const top = h.scroll.scrollTop;
    const rendered = h.vs.renderedWindow();
    const reported = h.windows.length;
    hide(h);
    expect(h.vs.renderedWindow()).toEqual(rendered);
    expect(h.windows).toHaveLength(reported);
    expect(h.endReached).toBe(0);
    show(h);
    expect(h.scroll.scrollTop).toBe(top);
    expect(h.vs.renderedWindow()).toEqual(rendered);
  });

  it('cuts the window when the count shrinks, and follows a count that grows', () => {
    const h = make({ count: 0, hidden: true, initialViewportSize: 240, ...sizes });
    h.count = 1000;
    h.settle();
    expect(h.vs.renderedWindow().range.start).toBe(0);
    expect(h.vs.renderedWindow().range.end).toBeGreaterThan(3);
    h.count = 3;
    h.settle();
    expect(h.vs.renderedWindow().indexes).toEqual([0, 1, 2]);
    expect(h.vs.renderedWindow().spaceAfter).toBe(0);
    expect(h.endReached).toBe(0);
    show(h);
    expect(h.endReached).toBe(1);
  });

  it('applies scrollToIndex when it shows', () => {
    const h = make({ count: 1000, hidden: true, ...sizes });
    h.vs.scrollToIndex(500, 'start');
    h.settle();
    show(h);
    expect(h.offsetInBox(500)).toBeCloseTo(0, 0);
  });
});

describe('data replaced while the list is hidden', () => {
  it('keeps the place when the data is replaced while hidden', () => {
    const h = make({ count: 1000, itemSize: 64 });
    h.keys = (index) => `a${String(index)}`;
    h.scrollTo(6400);
    h.settle();
    const top = h.scroll.scrollTop;
    h.hide();
    h.keys = (index) => `b${String(index)}`;
    h.settle();
    show(h);
    expect(h.scroll.scrollTop).toBe(top);
  });
});

describe('scrollToIndex while the list is hidden', () => {
  it('reads no item that is gone when the list got shorter', () => {
    const h = make({ count: 1000, itemSize: 32, hidden: true });
    h.keys = (index) => {
      if (index >= h.count) throw new Error(`item ${String(index)} is gone`);
      return index;
    };
    h.vs.scrollToIndex(500, 'start');
    h.count = 100;
    show(h);
    expect(h.scroll.scrollTop).toBe(0);
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 11 });
  });

  it('waits for a scroll element that does not exist yet, and follows the count until then', () => {
    let element: HTMLElement | null = null;
    let count = 0;
    const vs = createVirtualScroll({
      getScrollElement: () => element,
      getCount: () => count,
      itemSize: 32,
      initialViewportSize: 240,
      onWindowChange: () => undefined,
    });
    count = 1000;
    vs.update();
    expect(vs.renderedWindow().range).toEqual({ start: 0, end: 11 });
    vs.scrollToIndex(500, 'start');
    element = document.createElement('div');
    Object.defineProperty(element, 'clientHeight', { value: 240 });
    vs.update();
    expect(element.scrollTop).toBe(16_000);
    expect(vs.renderedWindow().indexes).toContain(500);
    vs.destroy();
  });
});

describe('an item without a box', () => {
  it('counts as its estimate', () => {
    const h = make({ count: 100, estimatedItemSize: 32, real: () => 64 });
    h.noBox.add(2);
    h.commit();
    h.vs.update();
    h.vs.scrollToIndex(10, 'start');
    expect(h.scroll.scrollTop).toBe(9 * 64 + 32);
  });
});

describe('a test without a layout (plain jsdom)', () => {
  it('sees the first window, and no end reached', () => {
    const box = document.createElement('div');
    const items = Array.from({ length: 20 }, () => document.createElement('div'));
    box.append(...items);
    document.body.append(box);
    let indexes: readonly number[] = [0, 1, 2];
    const onWindowChange = vi.fn((rendered: VirtualWindow) => {
      ({ indexes } = rendered);
    });
    const onEndReached = vi.fn();
    const vs = createVirtualScroll({
      getScrollElement: () => box,
      getCount: () => 20,
      estimatedItemSize: 32,
      getRenderedItems: () => indexes.map((index) => ({ element: items[index] ?? null, index })),
      initialViewportSize: 240,
      onWindowChange,
      onEndReached,
    });
    for (let round = 0; round < 10; round += 1) vs.update();
    expect(vs.renderedWindow().range).toEqual({ start: 0, end: 11 });
    expect(onWindowChange).not.toHaveBeenCalled();
    expect(onEndReached).not.toHaveBeenCalled();
    vs.destroy();
    box.remove();
  });
});
