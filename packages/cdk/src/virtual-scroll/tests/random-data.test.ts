// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cutVirtualWindow } from '../window';
import { Harness } from './harness';

const harnesses: Harness[] = [];

afterEach(() => {
  harnesses.splice(0).forEach((harness) => {
    harness.vs.destroy();
    harness.scroll.remove();
  });
});

const STEPS = 20;

/** Numbers in `[0, 1)`, the same ones for the same seed. */
function randomOf(seed: number): () => number {
  let state = seed * 7919 + 1;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

interface Row {
  readonly key: string;
  readonly size: number;
}

const actions = ['add above', 'add below', 'add around', 'replace below', 'scroll'] as const;

/** Runs random changes on one list, and gives each step that moved the first visible item. */
function jumpsOf(seed: number): string[] {
  const random = randomOf(seed);
  const pick = (from: number, to: number): number => from + Math.floor(random() * (to - from + 1));
  const fixed = random() < 0.3;
  let made = 0;
  const make = (count: number): Row[] =>
    Array.from({ length: count }, () => ({ key: `k${String((made += 1))}`, size: fixed ? 32 : pick(20, 80) }));
  let rows = make(pick(20, 120));
  const h = new Harness({
    count: rows.length,
    deferred: true,
    real: (index) => rows[index]?.size ?? 32,
    itemsOffset: random() < 0.5 ? 40 : 0,
    ...(fixed ? { itemSize: 32 } : { estimatedItemSize: 40 }),
  });
  harnesses.push(h);
  h.keys = (index) => rows[index]?.key ?? index;
  const settle = (): void => {
    for (let round = 0; round < 12; round += 1) {
      h.vs.update();
      h.commit();
    }
    h.vs.update();
  };
  settle();

  const jumps: string[] = [];
  for (let step = 0; step < STEPS; step += 1) {
    const action = actions[pick(0, actions.length - 1)] ?? 'scroll';
    const max = h.scroll.scrollHeight - h.viewport;
    if (action === 'scroll') {
      const places = [0, max, max - pick(0, 200), pick(0, Math.max(0, max))];
      h.scroll.scrollTop = places[pick(0, 3)] ?? 0;
      h.scroll.dispatchEvent(new Event('scroll'));
      h.runFrames();
      h.commit();
      settle();
      continue;
    }
    const first = [...h.elements.keys()].find((index) => h.offsetInBox(index) + h.real(index) > 0) ?? 0;
    const row = rows[first];
    const before = h.offsetInBox(first);
    const top = h.scroll.scrollTop;
    if (action === 'add above' || action === 'add around') rows = [...make(pick(1, 30)), ...rows];
    if (action === 'add below' || action === 'add around') rows = [...rows, ...make(pick(1, 30))];
    // Enough rows stay below the box, so that the place can be kept.
    if (action === 'replace below') rows = [...rows.slice(0, first + 1), ...make(pick(20, 40))];
    h.count = rows.length;
    h.render(cutVirtualWindow(h.vs.renderedWindow(), h.count));
    settle();
    const index = rows.findIndex((other) => other === row);
    const moved = h.elements.has(index) ? h.offsetInBox(index) - before : Number.NaN;
    if (!(Math.abs(moved) < 1))
      jumps.push(`seed ${String(seed)} step ${String(step)} ${action} at ${String(top)}: ${String(moved)}`);
  }
  return jumps;
}

describe('random changes of the data', () => {
  it('never move the first visible item', () => {
    const jumps = Array.from({ length: 30 }, (_, seed) => jumpsOf(seed)).flat();
    expect(jumps).toEqual([]);
  });
});
