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
});
