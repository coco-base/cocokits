// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { Harness } from './harness';

const harnesses: Harness[] = [];

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
});

/** A list that writes the space at once and renders the items later, at the end of the list. */
function atTheEnd(measured: boolean): Harness {
  const real = (): number => (measured ? 64 : 32);
  const harness = new Harness({
    count: 200,
    deferred: true,
    real,
    ...(measured ? { estimatedItemSize: 32 } : { itemSize: 32 }),
  });
  harnesses.push(harness);
  harness.commit();
  harness.vs.scrollToIndex(199, 'end');
  for (let round = 0; round < 10; round += 1) {
    harness.commit();
    harness.vs.update();
  }
  harness.runFrames();
  return harness;
}

/** The user scrolls; the module computes in the next frame, before the items are rendered. */
function scrollUp(harness: Harness, by: number): void {
  harness.scroll.scrollTop -= by;
  harness.scroll.dispatchEvent(new Event('scroll'));
  harness.runFrames();
}

function renderAll(harness: Harness): void {
  for (let round = 0; round < 10; round += 1) {
    harness.commit();
    harness.vs.update();
  }
}

/** The first item at the top of the box. */
function topItem(harness: Harness): number {
  return [...harness.elements.keys()].find((index) => harness.offsetInBox(index) + harness.real(index) > 0) ?? -1;
}

describe('the space is written before the items are rendered', () => {
  /** What happens between the window change and the render of its items. */
  const between = {
    // A render in a microtask.
    'the render comes at once': () => undefined,
    // A render a frame or two later.
    'a layout comes first': (harness: Harness) => {
      // Reading the offset lays the content out, as the browser does between the two.
      expect(harness.scroll.scrollTop).toBeGreaterThan(0);
    },
    // The scroll event of the clamp gets its frame.
    'a computation comes first': (harness: Harness) => {
      harness.vs.update();
    },
  };
  const rows = [false, true].flatMap((measured) =>
    Object.entries(between).map(([name, run]) => ({
      name: `${measured ? 'measured' : 'fixed'} sizes, ${name}`,
      measured,
      run,
    })),
  );

  it.each(rows)('moves the items by exactly the scrolled distance: $name', ({ measured, run }) => {
    const h = atTheEnd(measured);
    for (let step = 0; step < 12; step += 1) {
      const item = topItem(h);
      const before = h.offsetInBox(item);
      scrollUp(h, 50);
      run(h);
      renderAll(h);
      expect(h.offsetInBox(item) - before, `step ${String(step)}`).toBeCloseTo(50, 0);
    }
  });

  it('follows a user scroll made before the items are rendered', () => {
    const h = atTheEnd(false);
    scrollUp(h, 50);
    const offset = h.scroll.scrollTop - 100;
    h.scroll.scrollTop = offset;
    h.vs.update();
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(offset);
  });

  it('does not move the list again after a shorter list clamped it', () => {
    const h = atTheEnd(false);
    h.count = 100;
    h.vs.update();
    renderAll(h);
    const offset = h.scroll.scrollTop;
    h.count = 200;
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(offset);
  });

  it('keeps the correction of the sizes when the user scrolls between the render and the update', () => {
    const h = new Harness({ count: 1000, estimatedItemSize: 32, real: () => 64, deferred: true });
    harnesses.push(h);
    renderAll(h);
    h.vs.scrollToIndex(500, 'start');
    renderAll(h);
    for (let step = 0; step < 12; step += 1) {
      const item = topItem(h);
      const before = h.offsetInBox(item);
      scrollUp(h, 50);
      h.commit();
      scrollUp(h, 50);
      renderAll(h);
      expect(h.offsetInBox(item) - before, `step ${String(step)}`).toBeCloseTo(100, 0);
    }
  });

  it('does not correct for items below the place the user jumped to', () => {
    const h = new Harness({ count: 1000, estimatedItemSize: 32, real: () => 64, deferred: true });
    harnesses.push(h);
    renderAll(h);
    h.vs.scrollToIndex(500, 'start');
    h.commit();
    h.scroll.scrollTop = 5000;
    h.vs.update();
    expect(h.scroll.scrollTop).toBe(5000);
  });
});

describe('scrollToIndex right after items were added', () => {
  const sizes = [
    { name: 'fixed', options: { itemSize: 32 } },
    { name: 'measured', options: { estimatedItemSize: 32, real: () => 32 } },
  ];

  it.each(sizes)('reaches the new last item once it is rendered, $name sizes', ({ options }) => {
    const h = new Harness({ count: 100, deferred: true, ...options });
    harnesses.push(h);
    renderAll(h);
    h.count = 150;
    h.vs.scrollToIndex(149, 'end');
    const { indexes } = h.vs.renderedWindow();
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(150 * 32 - 240);
    // The first render after the call already shows the item.
    expect(indexes).toContain(149);
    // Reached: the alignment is over, a user scroll and a new count move nothing.
    h.scroll.scrollTop = 1000;
    renderAll(h);
    h.count = 200;
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(1000);
  });

  it('reaches an item that was measured before, when the content was too short for it', () => {
    const h = new Harness({ count: 100, deferred: true, estimatedItemSize: 32, real: () => 32 });
    harnesses.push(h);
    renderAll(h);
    h.vs.scrollToIndex(99, 'end');
    renderAll(h);
    h.count = 150;
    h.vs.scrollToIndex(99, 'start');
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(99 * 32);
  });

  it.each(sizes)('ends when the end of the list is as far as the box scrolls, $name sizes', ({ options }) => {
    const h = new Harness({ count: 5, deferred: true, ...options });
    harnesses.push(h);
    renderAll(h);
    h.vs.scrollToIndex(4, 'start');
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(0);
    h.count = 100;
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(0);
  });
});

describe('scrollToIndex with fixed sizes, rendered later', () => {
  function fixedList(): Harness {
    const harness = new Harness({ count: 200, deferred: true, itemSize: 32 });
    harnesses.push(harness);
    harness.commit();
    return harness;
  }

  it('goes to the item right after a user scroll that had no event yet', () => {
    const h = fixedList();
    h.scroll.scrollTop = 500;
    h.vs.scrollToIndex(100, 'start');
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(3200);
  });

  it('ends the alignment there, so items added before the window keep the place', () => {
    const h = fixedList();
    h.keys = (index) => `key-${String(index)}`;
    h.vs.scrollToIndex(100, 'start');
    renderAll(h);
    h.count = 210;
    h.keys = (index) => `key-${String(index - 10)}`;
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(3520);
  });
});
