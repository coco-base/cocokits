import { describe, expect, it } from 'vitest';
import type { EditableUnit } from '../segmented-field.types';
import { dateContext, harness } from './helpers';

describe('Backspace through every segment', () => {
  it('empties the field and emits none once the last digit is gone', () => {
    const h = harness(dateContext({ value: new Date(2027, 0, 20) }));
    const clear = (unit: EditableUnit, presses: number): void => {
      h.focus(unit);
      for (let count = 0; count < presses; count += 1) h.key(unit, 'Backspace');
    };
    clear('month', 1);
    clear('day', 2);
    clear('year', 4);
    expect(h.text).toBe('mm|/|dd|/|yyyy');
    expect(h.emitted.at(-1)?.value).toBeNull();
    expect(h.state.value).toBeNull();
  });
});
