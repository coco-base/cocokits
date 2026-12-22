// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { writeVirtualSpace } from '../index';
import { Harness } from './harness';

const harnesses: Harness[] = [];
afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
  document.head.innerHTML = '';
});

describe('writeVirtualSpace', () => {
  it('writes the spaces of the window as inline block padding in px', () => {
    const items = document.createElement('div');
    writeVirtualSpace(items, { indexes: [3, 4], range: { start: 3, end: 5 }, spaceBefore: 96, spaceAfter: 31_872.5 });
    expect(items.style.getPropertyValue('padding-block-start')).toBe('96px');
    expect(items.style.getPropertyValue('padding-block-end')).toBe('31872.5px');
  });
});

describe('a theme padding beside the space', () => {
  it('keeps the padding of the list element and adds the offset of the items element', () => {
    const style = document.createElement('style');
    style.textContent = '.list { padding-block-start: 4px; padding-block-end: 4px; }';
    document.head.append(style);
    const h = new Harness({ count: 100, itemSize: 32, itemsOffset: 4, scrollHeight: 3208 });
    harnesses.push(h);
    h.list.className = 'list';
    const rendered = h.vs.renderedWindow();
    writeVirtualSpace(h.items, rendered);
    const computed = getComputedStyle(h.list);
    expect(computed.getPropertyValue('padding-block-start')).toBe('4px');
    expect(computed.getPropertyValue('padding-block-end')).toBe('4px');
    expect(h.items.style.getPropertyValue('padding-block-start')).toBe(`${String(rendered.spaceBefore)}px`);
    expect(h.items.style.getPropertyValue('padding-block-end')).toBe(`${String(rendered.spaceAfter)}px`);
    h.vs.scrollToIndex(10, 'start');
    expect(h.scroll.scrollTop).toBe(4 + 10 * 32);
    h.vs.scrollToIndex(0, 'start');
    expect(h.scroll.scrollTop).toBe(0);
    h.vs.scrollToIndex(99, 'end');
    expect(h.scroll.scrollTop).toBe(2968);
  });
});

describe('one wrapper level and a loading backdrop', () => {
  const real = (index: number): number => (index % 21 === 0 ? 24 : 40);
  const make = () => {
    const h = new Harness({
      count: 63,
      estimatedItemSize: 32,
      real,
      groupSize: 21,
      itemsOffset: 8,
      scrollHeight: 8 + 63 * 32,
    });
    harnesses.push(h);
    return h;
  };
  const check = (h: Harness) => {
    const rendered = h.vs.renderedWindow();
    const total = Array.from({ length: 63 }, (_, index) => (h.everRendered.has(index) ? real(index) : 32)).reduce(
      (a, b) => a + b,
    );
    const sizes = rendered.indexes.reduce((sum, index) => sum + real(index), 0);
    expect(rendered.spaceBefore + sizes + rendered.spaceAfter).toBe(total);
  };

  it.each([0, 900])('keeps the total at offset %s', (offset) => {
    const h = make();
    h.scrollTo(offset);
    h.settle();
    check(h);
  });

  it.each([21, 30])('puts item %s at the top of the box', (target) => {
    const h = make();
    h.vs.scrollToIndex(target, 'start');
    h.settle();
    const rendered = h.vs.renderedWindow();
    expect(rendered.indexes).toContain(target);
    expect(h.offsetInBox(target)).toBeCloseTo(0, 0);
    const before = rendered.indexes.filter((index) => index < target).reduce((sum, index) => sum + real(index), 0);
    expect(h.scroll.scrollTop).toBe(8 + rendered.spaceBefore + before);
  });

  it('measures only the elements it is given, not the wrappers or the backdrop', () => {
    const h = make();
    h.settle();
    expect(h.items.children).toHaveLength(4);
    expect(h.items.children[0]?.children).toHaveLength(0);
  });
});
