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

function renderAll(h: Harness): void {
  for (let round = 0; round < 10; round += 1) {
    h.commit();
    h.vs.update();
  }
}

/** A list of 1000 items that renders its items after it wrote the space, with an item at the top of the box. */
function listAt(index: number, estimate: number, real: (index: number) => number, overscan = 3): Harness {
  const h = new Harness({ count: 1000, deferred: true, estimatedItemSize: estimate, real, overscan });
  harnesses.push(h);
  renderAll(h);
  h.vs.scrollToIndex(index, 'start');
  renderAll(h);
  return h;
}

/** The user scrolls and the module computes in the next frame, before the items are rendered. */
function scrollBy(h: Harness, by: number): void {
  h.scroll.scrollTop += by;
  h.scroll.dispatchEvent(new Event('scroll'));
  h.runFrames();
}

describe('a user scroll up past the items that have a size', () => {
  const sizes = [
    { estimate: 64, real: 32 },
    { estimate: 32, real: 64 },
  ];

  it.each(sizes)('moves the items by the scrolled distance (estimate $estimate, real $real)', ({ estimate, real }) => {
    const h = listAt(500, estimate, () => real);
    // More than the three items above the box that have a size, so an item without one is at the top of the box.
    scrollBy(h, -230);
    renderAll(h);
    expect(h.offsetInBox(500)).toBeCloseTo(230, 5);
  });

  it.each(sizes)('does so with a second scroll before the update (estimate $estimate, real $real)', (size) => {
    // Item 500 is the first one that is rendered. The second scroll moves it out of the box.
    const h = listAt(500, size.estimate, () => size.real, 0);
    scrollBy(h, -200);
    h.commit();
    h.scroll.scrollTop -= 60;
    renderAll(h);
    const first = Math.min(...h.elements.keys());
    expect(h.offsetInBox(first) + (500 - first) * size.real).toBeCloseTo(260, 5);
  });

  it('moves the items by the scrolled distance when an item above grew while it was not rendered', () => {
    let grown = 32;
    const h = listAt(500, 32, (index) => (index === 493 ? grown : 32));
    // Item 493 gets its size, then leaves the window.
    scrollBy(h, -200);
    renderAll(h);
    scrollBy(h, 200);
    renderAll(h);
    grown = 62;
    // The top of the box is inside item 493.
    scrollBy(h, -210);
    renderAll(h);
    expect(h.offsetInBox(500)).toBeCloseTo(210, 5);
  });

  it('stays where the user jumped to when no visible item is rendered', () => {
    const h = listAt(500, 32, () => 64, 0);
    const offset = h.scroll.scrollTop - 5000;
    scrollBy(h, -5000);
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(offset);
  });

  it('stays at the top of the list when the first item grew while it was not rendered', () => {
    let first = 32;
    const h = listAt(5, 32, (index) => (index === 0 ? first : 32), 0);
    first = 82;
    scrollBy(h, -160);
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(0);
  });
});

describe('a user scroll to the top while an item above the box grows', () => {
  // The list cannot tell this from items added at the front, where the place must stay.
  it('known limit: ends below the top by the growth, and a second scroll reaches the top', () => {
    let first = 32;
    const h = new Harness({
      count: 1000,
      deferred: true,
      estimatedItemSize: 32,
      real: (index) => (index === 0 ? first : 32),
    });
    harnesses.push(h);
    renderAll(h);
    scrollBy(h, 100);
    renderAll(h);
    first = 82;
    scrollBy(h, -100);
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(50);
    scrollBy(h, -50);
    renderAll(h);
    expect(h.scroll.scrollTop).toBe(0);
  });
});
