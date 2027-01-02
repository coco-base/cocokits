// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createVirtualScroll, writeVirtualSpace } from '../index';
import type { VirtualScroll, VirtualWindow } from '../index';
import { Harness, stubResizeObserver } from './harness';

const harnesses: Harness[] = [];
const observer = stubResizeObserver();

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
});

function make(options: ConstructorParameters<typeof Harness>[0]): Harness {
  const harness = new Harness(options);
  harnesses.push(harness);
  return harness;
}

describe('the resize observer', () => {
  it('works out the window again when the scroll element changes its size', () => {
    const h = make({ count: 10_000, itemSize: 32 });
    h.viewport = 480;
    observer.resize(h.scroll);
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 18 });
  });

  it('measures an item again when it changes its size, and keeps the anchor in place', () => {
    let tall = 0;
    const h = make({ count: 1000, estimatedItemSize: 32, real: (index) => (index === 98 ? 32 + tall : 32) });
    h.scrollTo(3200);
    tall = 50;
    const element = h.elements.get(98);
    if (!element) throw new Error('item 98 is not rendered');
    observer.resize(element);
    expect(h.scroll.scrollTop).toBe(3250);
    expect(h.offsetInBox(100)).toBe(0);
  });
});

describe('a scale transform on the list', () => {
  it.each([0.95, 1.1])('keeps the offset of scrollToIndex at scale %s, fixed sizes', (scale) => {
    const h = make({ count: 10_000, itemSize: 32, itemsOffset: 4 });
    h.scale = scale;
    h.vs.scrollToIndex(5000, 'center');
    const top = h.scroll.scrollTop;
    expect(top).toBeCloseTo(4 + 5000 * 32 + 16 - 120, 0);
    h.vs.update();
    expect(h.scroll.scrollTop).toBeCloseTo(top, 0);
    h.scale = 1;
    h.vs.update();
    expect(h.scroll.scrollTop).toBeCloseTo(top, 0);
  });

  it.each([
    { name: 'with an items element', options: { itemsOffset: 4 } },
    { name: 'without an items element', options: {} },
  ])('stores the size of an item without the scale, $name', ({ options }) => {
    const h = make({ count: 1000, estimatedItemSize: 32, real: () => 40, ...options });
    h.scale = 0.95;
    h.settle();
    const rendered = h.vs.renderedWindow();
    const unseen = 1000 - h.everRendered.size;
    expect(rendered.spaceAfter).toBe(unseen * 32 + (h.everRendered.size - rendered.indexes.length) * 40);
  });

  it('measures nothing at scale 0, the start of an opening animation', () => {
    const h = make({ count: 1000, estimatedItemSize: 32, real: () => 40, itemsOffset: 4, hidden: true });
    h.scale = 0;
    h.show();
    h.settle();
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 11 });
    expect(h.vs.renderedWindow().spaceAfter).toBe(989 * 32);
  });

  const kinds = [
    { name: 'fixed', sizes: { itemSize: 32 } },
    { name: 'measured', sizes: { estimatedItemSize: 32, real: () => 40 } },
  ];

  it.each(kinds)('keeps what is above the items in view when it opens from scale 0, $name sizes', ({ sizes }) => {
    const h = make({ count: 1000, itemsOffset: 40, hidden: true, ...sizes });
    h.scale = 0;
    h.show();
    h.settle();
    h.scale = 1;
    h.settle();
    expect(h.scroll.scrollTop).toBe(0);
  });

  it.each(kinds)('applies scrollToIndex again once the scale is above 0, $name sizes', ({ sizes }) => {
    const h = make({ count: 1000, itemsOffset: 40, hidden: true, ...sizes });
    h.scale = 0;
    h.show();
    h.vs.scrollToIndex(100, 'start');
    h.settle();
    h.scale = 1;
    h.settle();
    expect(h.offsetInBox(100)).toBe(0);
  });

  it('takes a box with a fraction of a pixel for no scale', () => {
    const h = make({ count: 1000, estimatedItemSize: 32, real: () => 40, viewport: 240.4 });
    h.settle();
    const { spaceAfter, indexes } = h.vs.renderedWindow();
    const unseen = 1000 - h.everRendered.size;
    expect(spaceAfter).toBe(unseen * 32 + (h.everRendered.size - indexes.length) * 40);
  });
});

describe('the offset of the items element', () => {
  it('is 0 for an items element without a box, as in a test without a layout', () => {
    const box = document.createElement('div');
    const items = document.createElement('div');
    box.append(items);
    Object.defineProperty(box, 'clientHeight', { value: 240 });
    const vs = createVirtualScroll({
      getScrollElement: () => box,
      getItemsElement: () => items,
      getCount: () => 1000,
      itemSize: 32,
      onWindowChange: () => undefined,
    });
    box.scrollTop = 3200;
    vs.update();
    expect(vs.renderedWindow().range).toEqual({ start: 97, end: 111 });
    // Up again: there is no scrollHeight that could have cut the offset.
    box.scrollTop = 640;
    vs.update();
    vs.update();
    expect(box.scrollTop).toBe(640);
    vs.scrollToIndex(100, 'start');
    vs.update();
    vs.update();
    expect(box.scrollTop).toBe(3200);
    vs.destroy();
  });

  it('keeps the place in a test without a layout when items are added before the window', () => {
    const box = document.createElement('div');
    Object.defineProperty(box, 'clientHeight', { value: 240 });
    let added = 0;
    const vs = createVirtualScroll({
      getScrollElement: () => box,
      getCount: () => 1000 + added,
      getKey: (index) => index - added,
      itemSize: 32,
      onWindowChange: () => undefined,
    });
    box.scrollTop = 3200;
    vs.update();
    added = 10;
    vs.update();
    expect(box.scrollTop).toBe(3520);
    vs.destroy();
  });

  it('moves nothing when the items element comes later', () => {
    const h = make({ count: 1000, itemSize: 32, itemsOffset: 40 });
    const getItemsElement = vi.fn<() => HTMLElement | null>(() => null);
    const vs = createVirtualScroll({
      getScrollElement: () => h.scroll,
      getItemsElement,
      getCount: () => 1000,
      itemSize: 32,
      onWindowChange: () => undefined,
    });
    getItemsElement.mockReturnValue(h.items);
    vs.update();
    expect(h.scroll.scrollTop).toBe(0);
    vs.scrollToIndex(100, 'start');
    expect(h.scroll.scrollTop).toBe(3240);
    vs.destroy();
  });
});

describe('scroll padding', () => {
  it.each([
    { value: '24px', start: 24 },
    { value: '10%', start: 24 },
    { value: 'auto', start: 0 },
  ])('keeps $value free at both edges', ({ value, start }) => {
    const h = make({ count: 1000, itemSize: 32 });
    h.scroll.style.setProperty('scroll-padding-block-start', value);
    h.scroll.style.setProperty('scroll-padding-block-end', value);
    h.vs.scrollToIndex(100, 'start');
    expect(h.scroll.scrollTop).toBe(3200 - start);
    h.vs.scrollToIndex(100, 'end');
    expect(h.scroll.scrollTop).toBe(3232 - 240 + start);
  });
});

describe('the callbacks', () => {
  it('runs the example of createVirtualScroll', async () => {
    const box = document.createElement('div');
    box.innerHTML = '<div class="items"></div>';
    Object.defineProperty(box, 'clientHeight', { value: 240 });
    const items = box.querySelector<HTMLElement>('.items');
    if (!items) throw new Error('no items element');
    const renderRows = (indexes: readonly number[]): void => {
      items.replaceChildren(...indexes.map((index) => document.createTextNode(`${String(index)} `)));
    };
    // The TSDoc example of createVirtualScroll, from here on.
    const draw = (rendered: VirtualWindow): void => {
      writeVirtualSpace(items, rendered);
      renderRows(rendered.indexes);
      queueMicrotask(() => {
        scroll.update();
      });
    };
    const scroll = createVirtualScroll({
      getScrollElement: () => box,
      getItemsElement: () => items,
      getCount: () => 10_000,
      itemSize: 32,
      onWindowChange: draw,
    });
    draw(scroll.renderedWindow());
    await Promise.resolve();
    expect(items.textContent).toBe('0 1 2 3 4 5 6 7 8 9 10 ');
    scroll.scrollToIndex(100, 'start');
    await Promise.resolve();
    expect(items.textContent).toContain('100');
    expect(items.style.getPropertyValue('padding-block-start')).toBe(`${String(97 * 32)}px`);
    scroll.update();
    expect(box.scrollTop).toBe(3200);
    expect(scroll.renderedWindow().range).toEqual({ start: 97, end: 111 });
    scroll.destroy();
  });

  it('calls nothing after destroy() inside onWindowChange', () => {
    const box = document.createElement('div');
    Object.defineProperty(box, 'clientHeight', { value: 240 });
    let count = 100;
    const onEndReached = vi.fn();
    const onWindowChange = vi.fn(() => {
      vs?.destroy();
    });
    const vs: VirtualScroll | undefined = createVirtualScroll({
      getScrollElement: () => box,
      getCount: () => count,
      itemSize: 32,
      initialViewportSize: 240,
      onWindowChange,
      onEndReached,
    });
    count = 5;
    vs.update();
    expect(onWindowChange).toHaveBeenCalledTimes(1);
    expect(onEndReached).not.toHaveBeenCalled();
  });

  it('reads the function form of estimatedItemSize and a late option at each use, a number once', () => {
    const box = document.createElement('div');
    Object.defineProperty(box, 'clientHeight', { value: 240 });
    const options: {
      estimatedItemSize: number | ((index: number) => number);
      getKeptIndexes?: () => readonly number[];
    } = { estimatedItemSize: () => 32 };
    const common = { getScrollElement: () => box, getCount: () => 100, getRenderedItems: () => [] };
    const live = Object.assign(options, { ...common, onWindowChange: () => undefined });
    const vs = createVirtualScroll(live);
    live.estimatedItemSize = () => 64;
    live.getKeptIndexes = () => [50];
    vs.update();
    expect(vs.renderedWindow().range).toEqual({ start: 0, end: 7 });
    expect(vs.renderedWindow().indexes).toContain(50);
    vs.destroy();
    const fixed = { ...common, estimatedItemSize: 32, onWindowChange: () => undefined };
    const other = createVirtualScroll(fixed);
    fixed.estimatedItemSize = 64;
    other.update();
    expect(other.renderedWindow().range).toEqual({ start: 0, end: 11 });
    other.destroy();
  });
});
