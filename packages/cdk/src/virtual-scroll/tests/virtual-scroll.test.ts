// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createVirtualScroll } from '../index';
import type { VirtualRange } from '../index';
import { Harness } from './harness';

const harnesses: Harness[] = [];
function make(...args: ConstructorParameters<typeof Harness>): Harness {
  const harness = new Harness(...args);
  harnesses.push(harness);
  return harness;
}

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
  document.head.innerHTML = '';
});

describe('window follows the scroll and the viewport', () => {
  it('starts with the window of offset 0 and the initial viewport size, then measures', () => {
    const h = make({ count: 10_000, itemSize: 32, viewport: 0, initialViewportSize: 240 });
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 11 });
    expect(h.windows).toHaveLength(0);
  });

  it('reports one change per frame of scrolling and none when the window stays', () => {
    const h = make({ count: 10_000, itemSize: 32 });
    expect(h.windows).toHaveLength(1);
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 11 });
    h.scroll.scrollTop = 3200;
    h.scroll.dispatchEvent(new Event('scroll'));
    h.scroll.scrollTop = 3210;
    h.scroll.dispatchEvent(new Event('scroll'));
    h.runFrames();
    expect(h.windows).toHaveLength(2);
    expect(h.vs.renderedWindow().range).toEqual({ start: 97, end: 111 });
    h.scroll.scrollTop = 3211;
    h.scroll.dispatchEvent(new Event('scroll'));
    h.runFrames();
    expect(h.windows).toHaveLength(2);
  });

  it('follows a new size of the scroll element on update()', () => {
    const h = make({ count: 10_000, itemSize: 32 });
    h.viewport = 480;
    h.vs.update();
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 18 });
  });
});

describe('kept indexes in an instance', () => {
  it('keeps 5000 with the range at 0 and calls the getter once per computation with that range', () => {
    const h = make({ count: 10_000, itemSize: 32 });
    const getter = vi.fn<(range: VirtualRange) => readonly number[]>(() => [5000, 10_000, -1]);
    h.kept = getter;
    h.vs.update();
    const rendered = h.vs.renderedWindow();
    expect(rendered.indexes.at(-1)).toBe(5000);
    expect(rendered.indexes).toEqual([...rendered.indexes].sort((a, b) => a - b));
    expect(rendered.indexes).not.toContain(10_000);
    expect(getter).toHaveBeenCalledTimes(1);
    expect(getter).toHaveBeenCalledWith(rendered.range);
    h.scrollTo(3200);
    expect(getter.mock.lastCall?.[0]).toEqual(h.vs.renderedWindow().range);
  });

  it('keeps start - 1 of the range of the computation', () => {
    const h = make({ count: 10_000, itemSize: 32 });
    h.kept = (range) => [range.start - 1];
    h.scrollTo(3200);
    expect(h.vs.renderedWindow().indexes[0]).toBe(96);
  });
});

describe('scrollToIndex, fixed sizes', () => {
  const rows = [
    { name: 'auto, item visible: nothing', from: 0, index: 2, align: 'auto' as const, top: 0 },
    { name: 'auto, item below: the least scroll', from: 0, index: 20, align: 'auto' as const, top: 432 },
    { name: 'auto, item above: the least scroll', from: 640, index: 5, align: 'auto' as const, top: 160 },
    { name: 'start', from: 0, index: 10, align: 'start' as const, top: 320 },
    { name: 'center', from: 0, index: 10, align: 'center' as const, top: 216 },
    { name: 'end', from: 0, index: 10, align: 'end' as const, top: 112 },
    { name: 'index 0 at the start goes to 0', from: 640, index: 0, align: 'start' as const, top: 0 },
    { name: 'the last index at the end goes to the end', from: 0, index: 99, align: 'end' as const, top: 2960 },
    { name: 'an index past the end is clamped', from: 0, index: 500, align: 'start' as const, top: 3168 },
    { name: 'a negative index is clamped', from: 640, index: -5, align: 'start' as const, top: 0 },
  ];
  it.each(rows)('$name', ({ from, index, align, top }) => {
    const h = make({ count: 100, itemSize: 32 });
    h.scrollTo(from);
    h.vs.scrollToIndex(index, align);
    expect(h.scroll.scrollTop).toBe(top);
    const clamped = Math.min(Math.max(index, 0), 99);
    expect(h.vs.renderedWindow().indexes).toContain(clamped);
    expect(h.windows.at(-1)).toBe(h.vs.renderedWindow());
  });

  it('keeps the item below a sticky header (scroll-padding-block-start: 40px)', () => {
    const h = make({ count: 100, itemSize: 32 });
    h.scroll.style.setProperty('scroll-padding-block-start', '40px');
    h.vs.scrollToIndex(10, 'start');
    expect(h.scroll.scrollTop).toBe(280);
    expect(10 * 32 - h.scroll.scrollTop).toBeGreaterThanOrEqual(40);
  });
});

describe('scrollToIndex, measured sizes', () => {
  it.each(['start', 'center', 'end', 'auto'] as const)('settles the %s alignment after the measurements', (align) => {
    const h = make({ count: 200, estimatedItemSize: 32, real: () => 64 });
    h.scroll.style.setProperty('scroll-padding-block-start', '40px');
    h.vs.scrollToIndex(50, align);
    h.settle();
    const top = h.offsetInBox(50);
    const bottom = top + 64;
    if (align === 'start') expect(top).toBeCloseTo(40, 0);
    if (align === 'center') expect(top + 32).toBeCloseTo(40 + (240 - 40) / 2, 0);
    if (align === 'end' || align === 'auto') expect(bottom).toBeCloseTo(240, 0);
    expect(top).toBeGreaterThanOrEqual(39);
    expect(bottom).toBeLessThanOrEqual(241);
  });

  it('ends the alignment when the user scrolls between the measurements', () => {
    const h = make({ count: 200, estimatedItemSize: 32, real: () => 64 });
    h.vs.scrollToIndex(50, 'start');
    h.scroll.scrollTop = 500;
    h.vs.update();
    h.settle();
    expect(h.scroll.scrollTop).not.toBe(50 * 32 + 96);
    const before = h.scroll.scrollTop;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(before);
  });
});

describe('scroll anchoring', () => {
  const anchorTop = (h: Harness, index: number) => h.offsetInBox(index);

  it('moves the offset by what an item before the anchor changed, the anchor stays', () => {
    const h = make({ count: 1000, estimatedItemSize: 32, real: () => 64 });
    h.scrollTo(1000);
    expect(h.scroll.scrollTop).toBeGreaterThan(1000);
    const anchor = [...h.elements.keys()].find((index) => h.offsetInBox(index) + 64 > 0) ?? -1;
    expect(anchorTop(h, anchor)).toBeCloseTo(-8, 0);
  });

  it('does not move the offset for the anchor or the items after it', () => {
    const h = make({ count: 1000, estimatedItemSize: 32, real: (index) => (index >= 31 ? 64 : 32) });
    h.scrollTo(1000);
    expect(h.scroll.scrollTop).toBe(1000);
  });

  it('keeps the distance of the anchor when the data is replaced and its key is still there', () => {
    const h = make({ count: 200, itemSize: 32 });
    h.keys = (index) => `a${String(index)}`;
    h.scrollTo(640);
    h.keys = (index) => (index < 5 ? `n${String(index)}` : `a${String(index - 5)}`);
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(640 + 5 * 32);
  });

  it('keeps the offset when the data is replaced and the anchor key is gone', () => {
    const h = make({ count: 200, itemSize: 32 });
    h.keys = (index) => `a${String(index)}`;
    h.scrollTo(640);
    h.keys = (index) => `b${String(index)}`;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(640);
  });

  it('changes no offset when items are added at the end', () => {
    const h = make({ count: 100, itemSize: 32 });
    h.scrollTo(640);
    h.count = 150;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(640);
  });

  it('empties the window and goes to offset 0 when the count becomes 0', () => {
    const h = make({ count: 100, itemSize: 32 });
    h.scrollTo(640);
    h.count = 0;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(0);
    expect(h.vs.renderedWindow()).toEqual({ indexes: [], range: { start: 0, end: 0 }, spaceBefore: 0, spaceAfter: 0 });
  });

  it('keeps the offset and recomputes the window when the viewport is resized', () => {
    const h = make({ count: 100, itemSize: 32 });
    h.scrollTo(640);
    h.viewport = 480;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(640);
    expect(h.vs.renderedWindow().range).toEqual({ start: 17, end: 38 });
  });
});

describe('end reached', () => {
  it('fires once per count and last key', () => {
    const h = make({ count: 100, itemSize: 32 });
    expect(h.endReached).toBe(0);
    h.scrollTo(100 * 32);
    expect(h.endReached).toBe(1);
    h.scrollTo(100 * 32 - 1);
    h.scrollTo(100 * 32);
    expect(h.endReached).toBe(1);
    h.count = 150;
    h.vs.update();
    expect(h.endReached).toBe(1);
    h.scrollTo(150 * 32);
    expect(h.endReached).toBe(2);
    h.keys = (index) => `n${String(index)}`;
    h.vs.update();
    expect(h.endReached).toBe(3);
  });
});

describe('overflow-anchor', () => {
  it('is none while attached and the earlier inline value is back after destroy', () => {
    const element = document.createElement('div');
    element.style.setProperty('overflow-anchor', 'auto');
    const vs = createVirtualScroll({
      getScrollElement: () => element,
      getCount: () => 10,
      itemSize: 32,
      onWindowChange: () => undefined,
    });
    expect(element.style.getPropertyValue('overflow-anchor')).toBe('none');
    vs.destroy();
    expect(element.style.getPropertyValue('overflow-anchor')).toBe('auto');
  });

  it('removes the property when there was none', () => {
    const element = document.createElement('div');
    const vs = createVirtualScroll({
      getScrollElement: () => element,
      getCount: () => 10,
      itemSize: 32,
      onWindowChange: () => undefined,
    });
    vs.destroy();
    expect(element.style.getPropertyValue('overflow-anchor')).toBe('');
  });
});

describe('destroy', () => {
  it('stops every listener, observer and pending frame, and every method does nothing', () => {
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe;
        unobserve = vi.fn();
        disconnect = disconnect;
      },
    );
    globalThis.window.ResizeObserver = globalThis.ResizeObserver;
    const h = make({ count: 10_000, estimatedItemSize: 32, real: () => 32 });
    expect(observe).toHaveBeenCalled();
    h.scroll.scrollTop = 3200;
    h.scroll.dispatchEvent(new Event('scroll'));
    h.vs.scrollToIndex(300, 'start');
    const calls = h.windows.length;
    const last = h.vs.renderedWindow();
    h.vs.destroy();
    expect(disconnect).toHaveBeenCalled();
    h.runFrames();
    h.scroll.scrollTop = 6400;
    h.scroll.dispatchEvent(new Event('scroll'));
    h.runFrames();
    h.vs.update();
    h.vs.scrollToIndex(5);
    expect(h.windows).toHaveLength(calls);
    expect(h.scroll.scrollTop).toBe(6400);
    expect(h.vs.renderedWindow()).toBe(last);
    expect(h.scroll.style.getPropertyValue('overflow-anchor')).toBe('');
    vi.unstubAllGlobals();
  });
});

describe('reads once or live', () => {
  it('sees a new count on the next update and the next scroll', () => {
    const h = make({ count: 100, itemSize: 32, overscan: 1 });
    expect(h.vs.renderedWindow().range.end).toBe(9);
    h.count = 5;
    h.vs.update();
    expect(h.vs.renderedWindow().range).toEqual({ start: 0, end: 5 });
    h.count = 500;
    h.scrollTo(320);
    expect(h.vs.renderedWindow().range).toEqual({ start: 9, end: 19 });
  });

  it('ignores an overscan value changed on an existing instance', () => {
    const element = document.createElement('div');
    Object.defineProperty(element, 'clientHeight', { value: 240 });
    const options = {
      getScrollElement: () => element,
      getCount: () => 100,
      itemSize: 32,
      overscan: 1,
      onWindowChange: () => undefined,
    };
    const vs = createVirtualScroll(options);
    const before = vs.renderedWindow();
    (options as { overscan: number }).overscan = 10;
    vs.update();
    expect(vs.renderedWindow()).toEqual(before);
    vs.destroy();
  });
});
