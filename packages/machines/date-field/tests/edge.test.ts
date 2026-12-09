import { describe, expect, it } from 'vitest';
import { segmentedFieldKeymap } from '../segmented-field-keys';
import type { EditableUnit, SegmentedFieldKey } from '../segmented-field.types';
import { dateContext, harness } from './helpers';

const VALUE = new Date(2026, 11, 5);
const KEYS = Object.keys(segmentedFieldKeymap) as SegmentedFieldKey[];
const UNITS: EditableUnit[] = ['month', 'day', 'year'];

describe('the edge effect (criterion 22)', () => {
  it('reports the four places where focus stays', () => {
    const last = harness(dateContext({ value: VALUE }));
    expect(last.key('year', 'ArrowRight')).toEqual({ edge: 'after-last' });
    const first = harness(dateContext({ value: VALUE }));
    expect(first.key('month', 'ArrowLeft')).toEqual({ edge: 'before-first' });
    const digit = harness(dateContext());
    digit.type('year', '202');
    expect(digit.type('year', '6')).toEqual({ edge: 'after-last' });
    const empty = harness(dateContext());
    expect(empty.key('month', 'Backspace')).toEqual({ edge: 'before-first' });
  });

  it('keeps focus where it is: no focus effect and the focused unit does not change', () => {
    const h = harness(dateContext({ value: VALUE }));
    h.focus('year');
    h.key('year', 'ArrowRight');
    expect(h.state.focused).toBe('year');
    expect(h.effects.at(-1)?.focus).toBeUndefined();
  });

  it.each(UNITS.flatMap((unit) => KEYS.map((key) => [unit, key] as const)))(
    'reports an edge for %s %s only in the table rows',
    (unit, key) => {
      const h = harness(dateContext({ value: VALUE }));
      const edge = h.key(unit, key).edge;
      const expected =
        (unit === 'year' && key === 'ArrowRight' && 'after-last') ||
        (unit === 'month' && key === 'ArrowLeft' && 'before-first') ||
        undefined;
      expect(edge).toBe(expected);
    },
  );

  it('reports no edge for a digit that leaves room, a middle unit or a letter', () => {
    const h = harness(dateContext());
    expect(h.type('year', '2').edge).toBeUndefined();
    expect(h.type('month', '12').edge).toBeUndefined();
    expect(h.key('day', 'Backspace').edge).toBeUndefined();
  });

  it('reports nothing for a disabled field and only the two arrows for a read-only one', () => {
    const disabled = harness(dateContext({ value: VALUE, disabled: true }));
    expect(disabled.key('year', 'ArrowRight')).toEqual({});
    expect(disabled.key('month', 'ArrowLeft')).toEqual({});
    const readOnly = harness(dateContext({ value: VALUE, readOnly: true }));
    expect(readOnly.key('year', 'ArrowRight')).toEqual({ edge: 'after-last' });
    expect(readOnly.key('month', 'ArrowLeft')).toEqual({ edge: 'before-first' });
    expect(readOnly.key('month', 'Backspace')).toEqual({});
    expect(readOnly.type('year', '2026')).toEqual({});
  });
});
