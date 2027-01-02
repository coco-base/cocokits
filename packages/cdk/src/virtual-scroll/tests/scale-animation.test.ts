// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Harness } from './harness';

const ENDS = ['animationend', 'animationcancel', 'transitionend', 'transitioncancel'];
const harnesses: Harness[] = [];

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
  vi.restoreAllMocks();
});

/** Renders only after a window change, as a framework does. */
function renderChanges(h: Harness): void {
  for (let seen = -1; seen !== h.windows.length;) {
    seen = h.windows.length;
    h.commit();
    h.vs.update();
  }
}

/** A list that an animation opens from scale 0, and that was asked for item 800 there. */
function opening(): Harness {
  const h = new Harness({
    count: 1000,
    deferred: true,
    estimatedItemSize: 20,
    real: () => 30,
    itemsOffset: 0,
    overscan: 1,
  });
  harnesses.push(h);
  h.scale = 0;
  h.vs.scrollToIndex(800, 'start');
  renderChanges(h);
  return h;
}

/** An event of an element around the scroll element. It never passes through the scroll element. */
function end(h: Harness, type: string): void {
  const windows = h.windows.length;
  h.scroll.parentElement?.dispatchEvent(new Event(type, { bubbles: true }));
  if (h.windows.length !== windows) renderChanges(h);
}

/** Counts the listeners for the end of an animation that are on the document. */
function countListeners(): () => number {
  const added = vi.spyOn(document, 'addEventListener');
  const removed = vi.spyOn(document, 'removeEventListener');
  const lastCall = (spy: { mock: { calls: unknown[][]; invocationCallOrder: number[] } }, type: string): number =>
    spy.mock.invocationCallOrder[spy.mock.calls.findLastIndex((call) => call[0] === type)] ?? 0;
  return () => ENDS.filter((type) => lastCall(added, type) > lastCall(removed, type)).length;
}

describe('scrollToIndex while an animation around the list is at scale 0', () => {
  it.each(ENDS)('shows the item at its place after the %s', (type) => {
    const h = opening();
    h.scale = 1;
    end(h, type);
    expect(h.offsetInBox(800)).toBeCloseTo(0, 5);
  });

  it('waits on while another animation ends, asks for no frame and stops when the list is open', () => {
    const count = countListeners();
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    const h = opening();
    frame.mockClear();
    end(h, 'animationend');
    expect(count()).toBe(ENDS.length);
    h.scale = 1;
    end(h, 'animationend');
    expect(h.offsetInBox(800)).toBeCloseTo(0, 5);
    expect(count()).toBe(0);
    expect(frame).not.toHaveBeenCalled();
  });

  it('leaves no listener after destroy', () => {
    const count = countListeners();
    const h = opening();
    expect(count()).toBe(ENDS.length);
    h.vs.destroy();
    expect(count()).toBe(0);
  });
});
