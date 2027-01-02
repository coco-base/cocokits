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

const maxOf = (h: Harness): number => h.scroll.scrollHeight - h.viewport;

function renderAll(h: Harness): void {
  for (let round = 0; round < 30; round += 1) {
    h.commit();
    h.vs.update();
  }
}

/** A list that renders its items after it wrote the space, already rendered once. */
function make(options: ConstructorParameters<typeof Harness>[0]): Harness {
  const h = new Harness({ deferred: true, ...options });
  harnesses.push(h);
  renderAll(h);
  return h;
}

function userScroll(h: Harness, top: number): void {
  h.scroll.scrollTop = top;
  h.scroll.dispatchEvent(new Event('scroll'));
  h.runFrames();
}

describe('items smaller than their estimate, at the end of the list', () => {
  const sizes = [
    { estimate: 64, real: 32 },
    { estimate: 40, real: 32 },
    { estimate: 64, real: 20 },
    { estimate: 32, real: 64 },
  ];

  it.each(sizes)('scrolls to the last item (estimate $estimate, real $real)', ({ estimate, real }) => {
    const h = make({ count: 1000, estimatedItemSize: estimate, real: () => real });
    h.vs.scrollToIndex(999, 'end');
    renderAll(h);
    expect(h.offsetInBox(999)).toBeCloseTo(240 - real, 5);
  });

  it.each(sizes)('stays at the end after a drag to it (estimate $estimate, real $real)', ({ estimate, real }) => {
    const h = make({ count: 1000, estimatedItemSize: estimate, real: () => real });
    userScroll(h, maxOf(h));
    h.commit();
    h.vs.update();
    // Larger items push the end away, as they do in a list without this module.
    if (real > estimate) userScroll(h, maxOf(h));
    renderAll(h);
    expect(maxOf(h) - h.scroll.scrollTop).toBeLessThan(1);
  });

  it('stays at the end when the user drags to it between the render and the update', () => {
    const h = make({ count: 1000, estimatedItemSize: 64, real: () => 32 });
    // The last items have their sizes, so nothing at the end cuts the offset.
    h.vs.scrollToIndex(999, 'end');
    renderAll(h);
    userScroll(h, 20_000);
    h.commit();
    h.scroll.scrollTop = maxOf(h);
    renderAll(h);
    expect(maxOf(h) - h.scroll.scrollTop).toBeLessThan(1);
  });

  it('follows a user who leaves the end between the render and the update', () => {
    const h = make({ count: 1000, estimatedItemSize: 40, real: () => 32 });
    userScroll(h, maxOf(h));
    h.commit();
    const before = h.offsetInBox(997);
    h.scroll.scrollTop -= 20;
    h.vs.update();
    renderAll(h);
    expect(h.offsetInBox(997) - before).toBeCloseTo(20, 5);
  });

  it.each([31.9, 32.3, 32.45, 32.55])('takes a fraction of a pixel at the end for no user scroll (%s)', (real) => {
    const h = make({ count: 1000, estimatedItemSize: 64, real: () => real });
    // The alignment of an item near the end goes on only while the user does not scroll.
    h.vs.scrollToIndex(996, 'end');
    renderAll(h);
    expect(h.offsetInBox(996)).toBeCloseTo(240 - real, 1);
  });

  it('follows half a pixel of user scroll away from an end with a fraction', () => {
    const h = make({ count: 101, itemSize: 32.46 });
    userScroll(h, 101 * 32.46);
    renderAll(h);
    const end = h.scroll.scrollTop;
    userScroll(h, end - 0.5);
    renderAll(h);
    expect(h.scroll.scrollTop).toBeCloseTo(end - 0.5, 5);
  });

  it('keeps the end edge of an item in the middle of the list', () => {
    const h = make({ count: 1000, estimatedItemSize: 64, real: () => 32 });
    h.vs.scrollToIndex(500, 'end');
    renderAll(h);
    expect(h.offsetInBox(500)).toBeCloseTo(240 - 32, 5);
  });
});

describe('data that changes before the window', () => {
  it('keeps the place when the shorter content cut the offset', () => {
    const h = make({ count: 1000, itemSize: 32 });
    h.keys = (index) => `a${String(index)}`;
    userScroll(h, 640 * 32);
    renderAll(h);
    h.count = 500;
    h.keys = (index) => `a${String(index + 500)}`;
    // The list renders the cut window before the update.
    h.render({ indexes: [499], range: { start: 499, end: 500 }, spaceBefore: 499 * 32, spaceAfter: 0 });
    expect(h.scroll.scrollTop).toBe(500 * 32 - 240);
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(140 * 32);
  });

  it('keeps the place and the distance of the user when both change at once', () => {
    const h = make({ count: 1000, itemSize: 32 });
    h.keys = (index) => `a${String(index)}`;
    userScroll(h, 6400);
    renderAll(h);
    h.count = 1050;
    h.keys = (index) => (index < 50 ? `n${String(index)}` : `a${String(index - 50)}`);
    h.scroll.scrollTop = 6420;
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(6420 + 50 * 32);
  });
});

describe('a write that the content is too short for, with a new count', () => {
  it('reaches the last item when a kept item renders later', () => {
    const h = make({ count: 200, itemSize: 32 });
    h.count = 201;
    h.kept = () => [50];
    h.vs.scrollToIndex(200, 'end');
    // A paint between the space and the items.
    expect(h.scroll.scrollTop).toBeGreaterThan(0);
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(201 * 32 - 240);
  });
});
