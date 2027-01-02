// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cutVirtualWindow } from '../window';
import { Harness, type HarnessOptions } from './harness';

const harnesses: Harness[] = [];

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
});

/** A new count with new keys: the list renders the old window with the new data, as the frameworks do. */
function setData(h: Harness, keys: readonly string[]): void {
  h.count = keys.length;
  h.keys = (index) => keys[index] ?? index;
  h.render(cutVirtualWindow(h.vs.renderedWindow(), h.count));
}

function settle(h: Harness): void {
  for (let round = 0; round < 20; round += 1) {
    h.vs.update();
    h.commit();
  }
  h.vs.update();
}

const named = (name: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) => name + String(index));

const maxOf = (h: Harness): number => h.scroll.scrollHeight - h.viewport;

function userScroll(h: Harness, top: number): void {
  h.scroll.scrollTop = top;
  h.scroll.dispatchEvent(new Event('scroll'));
  h.runFrames();
  h.commit();
  settle(h);
}

/** 100 items `a0` to `a99`, scrolled to a distance from the end. */
function nearTheEnd(distance: number, options: Partial<HarnessOptions>): Harness {
  const h = new Harness({ count: 100, deferred: true, ...options });
  harnesses.push(h);
  setData(h, named('a', 100));
  settle(h);
  userScroll(h, maxOf(h));
  userScroll(h, maxOf(h) - distance);
  return h;
}

const sizes = [
  { name: 'fixed', options: { itemSize: 32 } },
  { name: 'measured', options: { estimatedItemSize: 32, real: () => 32 } },
  { name: 'measured and larger', options: { estimatedItemSize: 32, real: () => 50 } },
  { name: 'measured and smaller', options: { estimatedItemSize: 50, real: () => 32 } },
];

describe('items added above while the user is near the end', () => {
  const rows = sizes.flatMap((size) =>
    [0, 60].flatMap((distance) => [1, 5, 20].map((added) => ({ ...size, distance, added }))),
  );

  it.each(rows)('$added added at $distance px from the end, $name sizes', ({ options, distance, added }) => {
    const h = nearTheEnd(distance, options);
    const before = h.offsetInBox(97);
    setData(h, [...named('n', added), ...named('a', 100)]);
    settle(h);
    expect(h.elements.has(97 + added)).toBe(true);
    expect(h.offsetInBox(97 + added)).toBeCloseTo(before, 5);
  });

  it.each(sizes)('keeps the place for more items before the first ones are rendered, $name sizes', ({ options }) => {
    const h = nearTheEnd(60, options);
    const before = h.offsetInBox(97);
    setData(h, [...named('n', 20), ...named('a', 100)]);
    h.vs.update();
    setData(h, [...named('m', 20), ...named('n', 20), ...named('a', 100)]);
    settle(h);
    expect(h.elements.has(137)).toBe(true);
    expect(h.offsetInBox(137)).toBeCloseTo(before, 5);
  });

  it('keeps the place in a scaled list', () => {
    const h = nearTheEnd(0, { estimatedItemSize: 32, real: () => 40, itemsOffset: 40 });
    h.scale = 0.5;
    h.vs.update();
    const before = h.offsetInBox(97);
    setData(h, [...named('n', 20), ...named('a', 100)]);
    settle(h);
    expect(h.elements.has(117)).toBe(true);
    expect(h.offsetInBox(117)).toBeCloseTo(before, 5);
  });

  it.each(sizes)('keeps the place when the list is hidden before the items are rendered, $name sizes', (size) => {
    const h = nearTheEnd(0, size.options);
    const before = h.offsetInBox(97);
    setData(h, [...named('n', 20), ...named('a', 100)]);
    h.vs.update();
    h.hide();
    h.vs.update();
    h.commit();
    h.show();
    settle(h);
    expect(h.elements.has(117)).toBe(true);
    expect(h.offsetInBox(117)).toBeCloseTo(before, 5);
  });
});

describe('a user scroll while items are added above', () => {
  it.each(sizes.flatMap((size) => [-20, -100, 20, 60].map((by) => ({ ...size, by }))))(
    'moves the items by $by px when both come at once, $name sizes',
    ({ options, by }) => {
      const h = nearTheEnd(60, options);
      const before = h.offsetInBox(96);
      h.scroll.scrollTop += by;
      setData(h, [...named('n', 20), ...named('a', 100)]);
      settle(h);
      expect(h.elements.has(116)).toBe(true);
      expect(h.offsetInBox(116)).toBeCloseTo(before - by, 5);
    },
  );

  it.each(sizes)('stays where the user scrolls before the new items are rendered, $name sizes', ({ options }) => {
    const h = nearTheEnd(60, options);
    const old = h.vs.renderedWindow();
    setData(h, [...named('n', 20), ...named('a', 100)]);
    h.vs.update();
    // The list still shows the old window and its space.
    h.render(old);
    h.scroll.scrollTop -= 50;
    const offset = h.scroll.scrollTop;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(offset);
    settle(h);
    expect(h.scroll.scrollTop).toBe(offset);
  });

  it.each(sizes)('moves the items by 50 px when only the space is rendered, $name sizes', ({ options }) => {
    const h = nearTheEnd(60, options);
    const before = h.offsetInBox(96);
    setData(h, [...named('n', 20), ...named('a', 100)]);
    h.vs.update();
    h.scroll.scrollTop -= 50;
    settle(h);
    expect(h.offsetInBox(116)).toBeCloseTo(before + 50, 5);
  });

  it.each(sizes)('stays where the user jumps to at the same time, $name sizes', ({ options }) => {
    const h = nearTheEnd(0, options);
    h.scroll.scrollTop = 800;
    setData(h, [...named('n', 20), ...named('a', 100)]);
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(800);
  });
});

describe('a place the box never reaches', () => {
  it('is forgotten once the items are rendered, so a list that grows later does not move', () => {
    // The items are smaller than the fixed size says, so the content stays shorter than the list expects.
    const h = nearTheEnd(0, { itemSize: 32, real: () => 30 });
    userScroll(h, 1600);
    setData(h, named('a', 52));
    settle(h);
    const offset = h.scroll.scrollTop;
    expect(offset).toBe(maxOf(h));
    setData(h, named('a', 200));
    settle(h);
    expect(h.scroll.scrollTop).toBe(offset);
  });

  it('is not written again for ever when the list writes no space', () => {
    const h = nearTheEnd(0, { itemSize: 32 });
    const rendered = h.vs.renderedWindow();
    setData(h, [...named('n', 20), ...named('a', 100)]);
    // The list never renders the new window.
    for (let round = 0; round < 30; round += 1) {
      h.vs.update();
      h.render(rendered);
    }
    const offset = h.scroll.scrollTop;
    h.render({ ...rendered, spaceAfter: 5000 });
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(offset);
  });

  it('is the end of the list when the list gets shorter at the same time', () => {
    const h = nearTheEnd(0, { itemSize: 32 });
    setData(h, [...named('n', 20), ...named('a', 95)]);
    settle(h);
    expect(h.scroll.scrollTop).toBe(115 * 32 - 240);
    const offset = h.scroll.scrollTop;
    setData(h, [...named('n', 20), ...named('a', 95), ...named('z', 50)]);
    settle(h);
    expect(h.scroll.scrollTop).toBe(offset);
  });
});

describe('items added above a list with content before its items', () => {
  const rows = [3, 20].flatMap((added) => [0, 20].map((top) => ({ added, top })));

  it.each(rows)('$added added at offset $top keep the place', ({ added, top }) => {
    const h = new Harness({
      count: 100,
      deferred: true,
      estimatedItemSize: 40,
      real: () => 80,
      itemsOffset: 40,
    });
    harnesses.push(h);
    setData(h, named('a', 100));
    settle(h);
    userScroll(h, top);
    setData(h, [...named('n', added), ...named('a', 100)]);
    settle(h);
    expect(h.elements.has(added)).toBe(true);
    expect(h.offsetInBox(added)).toBeCloseTo(40 - top, 5);
  });
});

describe('the item that keeps its place', () => {
  const scrolledUp = (options: Partial<HarnessOptions>): Harness => {
    const h = new Harness({ count: 100, deferred: true, ...options });
    harnesses.push(h);
    setData(h, named('a', 100));
    settle(h);
    userScroll(h, 1000);
    userScroll(h, 800);
    return h;
  };

  it.each(sizes.slice(0, 2))('is the first visible one after a scroll up, $name sizes', ({ options }) => {
    const items = named('a', 100);
    const added = scrolledUp(options);
    setData(added, [...items.slice(0, 27), ...named('n', 5), ...items.slice(27)]);
    settle(added);
    expect(added.scroll.scrollTop).toBe(800);

    const removed = scrolledUp(options);
    setData(removed, [...items.slice(0, 26), ...items.slice(28)]);
    settle(removed);
    expect(removed.scroll.scrollTop).toBe(800);
  });

  it.each(sizes)(
    'is none in a list without a scrollbar: it stays at the top when it gets long, $name sizes',
    ({ options }) => {
      const h = new Harness({ count: 100, deferred: true, ...options });
      harnesses.push(h);
      setData(h, named('a', 100));
      settle(h);
      for (const found of [['a50'], ['a90', 'a91', 'a92']]) {
        setData(h, found);
        settle(h);
        setData(h, named('a', 100));
        settle(h);
        expect(h.scroll.scrollTop).toBe(0);
      }
    },
  );
});
