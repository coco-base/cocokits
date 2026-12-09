import { describe, expect, it } from 'vitest';
import { dateContext, harness, hms, TODAY, timeContext, ymd } from './harness';
import * as entry from '../index';
import { TIME_FIELD_DEFAULT_LABELS, getTimeFieldContext, getTimeFieldUnits } from '../index';

describe('@cocokits/machines/time-field', () => {
  it('exports the block only; the engine is imported from date-field', () => {
    expect(Object.keys(entry).sort()).toEqual(
      [
        'TIME_FIELD_DEFAULT_LABELS',
        'getTimeFieldContext',
        'getTimeFieldUnits',
        'timeFieldAnatomy',
        'timeFieldMeta',
      ].sort(),
    );
  });

  it('chooses the units from the granularity and the hour cycle', () => {
    expect(getTimeFieldUnits('en-US')).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(getTimeFieldUnits('de-DE')).toEqual(['hour', 'minute']);
    expect(getTimeFieldUnits('de-DE', 'second')).toEqual(['hour', 'minute', 'second']);
    expect(getTimeFieldUnits('en-US', 'hour', 24)).toEqual(['hour']);
    expect(getTimeFieldUnits('de-DE', 'minute', 12)).toEqual(['hour', 'minute', 'dayPeriod']);
  });

  it('builds the context of the block with the default labels under the given ones', () => {
    const context = getTimeFieldContext({
      locale: 'en-US',
      value: null,
      generatedId: 'x',
      labels: { hourPlaceholder: 'hh' },
    });
    expect(context.anatomy.classes.root).toBe('cck-time-field');
    expect(context.labels).toEqual({ ...TIME_FIELD_DEFAULT_LABELS, hourPlaceholder: 'hh' });
  });
});

describe('the Time field passes the half-filled rows (criterion 21)', () => {
  const VALUE = new Date(2026, 11, 5, 14, 35, 20);

  it('emits once the last empty unit is filled, from the day passed in', () => {
    const h = harness(timeContext({ hourCycle: 24 }));
    h.type('hour', '09');
    expect(h.emitted).toEqual([]);
    expect(h.state.incomplete).toBe(true);
    h.type('minute', '30');
    expect(h.emitted).toHaveLength(1);
    expect(ymd(h.emitted[0]?.value ?? null)).toBe(ymd(TODAY));
    expect(hms(h.emitted[0]?.value ?? null)).toBe('9:30:0');
  });

  it('keeps the value while a unit is emptied and shows it again on blur', () => {
    const value = new Date(2026, 11, 5, 14, 5, 20);
    const h = harness(timeContext({ value }));
    h.focus('minute');
    h.key('minute', 'Backspace');
    expect(h.text).toBe('2|:|––| |PM');
    expect(h.state.value).toEqual(value);
    h.blur();
    expect(h.text).toBe('2|:|05| |PM');
    expect(h.emitted).toEqual([]);
  });

  it('empties to null, restores on reset and shows an outside write without emitting', () => {
    const h = harness(timeContext({ value: VALUE }));
    h.send({ type: 'VALUE.SYNC', value: new Date(2026, 0, 1, 8, 5) });
    expect(h.text).toBe('8|:|05| |AM');
    h.send({ type: 'FORM.RESET', value: VALUE });
    expect(h.emitted).toEqual([{ value: VALUE, reason: 'form-reset' }]);
    h.send({ type: 'VALUE.SYNC', value: null });
    expect(h.text).toBe('––|:|––| |AM');
  });

  it('keeps the date of a value shared with a Date field, and the time of the Date field', () => {
    const shared = new Date(2026, 11, 5, 14, 35, 20);
    const time = harness(timeContext({ value: shared }));
    time.type('minute', '10');
    const afterTime = time.emitted.at(-1)?.value ?? null;
    expect(ymd(afterTime)).toBe('2026-12-5');
    const date = harness(dateContext({ value: afterTime }));
    date.type('day', '9');
    expect(hms(date.emitted.at(-1)?.value ?? null)).toBe('14:10:20');
  });

  it('is disabled and read-only like the Date field', () => {
    const disabled = harness(timeContext({ value: VALUE, disabled: true }));
    disabled.key('hour', 'ArrowUp');
    expect(disabled.emitted).toEqual([]);
    const readOnly = harness(timeContext({ value: VALUE, readOnly: true }));
    readOnly.key('hour', 'ArrowUp');
    expect(readOnly.emitted).toEqual([]);
    expect(readOnly.key('hour', 'ArrowRight')).toEqual({ focus: 'minute' });
  });
});
