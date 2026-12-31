import { describe, expect, it } from 'vitest';
import { toFloatingPlacement } from '../index';
import { fromFloatingPlacement } from '../placement';

describe('toFloatingPlacement', () => {
  it.each([
    { side: 'top', align: 'center', expected: 'top' },
    { side: 'bottom', align: 'start', expected: 'bottom-start' },
    { side: 'left', align: 'center', expected: 'left' },
    { side: 'right', align: 'end', expected: 'right-end' },
    { side: 'bottom', align: 'stretch', expected: 'bottom-start' },
    { side: 'left', align: 'stretch', expected: 'left-start' },
  ] as const)('maps $side/$align to $expected', ({ side, align, expected }) => {
    expect(toFloatingPlacement(side, align)).toBe(expected);
  });
});

describe('fromFloatingPlacement', () => {
  it('inverts toFloatingPlacement', () => {
    for (const side of ['top', 'bottom', 'left', 'right'] as const) {
      for (const align of ['start', 'center', 'end', 'stretch'] as const) {
        expect(fromFloatingPlacement(toFloatingPlacement(side, align), align)).toEqual({ side, align });
      }
    }
  });

  it('reports a flipped alignment, and keeps stretch in every case', () => {
    expect(fromFloatingPlacement('top-end', 'start')).toEqual({ side: 'top', align: 'end' });
    expect(fromFloatingPlacement('top-end', 'stretch')).toEqual({ side: 'top', align: 'stretch' });
  });
});
