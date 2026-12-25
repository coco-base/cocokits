import { describe, expect, it } from 'vitest';
import { dateContext, harness, hms, timeContext, ymd } from './helpers';

const VALUE = new Date(2026, 11, 5, 14, 35, 20);
const date = (value: Date | null = VALUE) => harness(dateContext({ value }));
const time = (props = {}) => harness(timeContext({ value: new Date(2026, 11, 5, 14, 35, 20), ...props }));

describe('focus keys (criterion 3)', () => {
  it('Right and Left move to the next and previous editable segment, skipping the literals', () => {
    const h = date();
    expect(h.key('month', 'ArrowRight')).toEqual({ focus: 'day' });
    expect(h.state.focused).toBe('day');
    expect(h.key('day', 'ArrowRight')).toEqual({ focus: 'year' });
    expect(h.key('year', 'ArrowLeft')).toEqual({ focus: 'day' });
  });

  it('Right on the last and Left on the first stay and report the edge', () => {
    const h = date();
    expect(h.key('year', 'ArrowRight')).toEqual({ edge: 'after-last' });
    expect(h.key('month', 'ArrowLeft')).toEqual({ edge: 'before-first' });
  });
});

describe('step keys', () => {
  it.each([
    ['month', 'ArrowUp', '1|/|5|/|2026'],
    ['month', 'ArrowDown', '11|/|5|/|2026'],
    ['month', 'PageUp', '2|/|5|/|2026'],
    ['month', 'PageDown', '10|/|5|/|2026'],
    ['month', 'Home', '1|/|5|/|2026'],
    ['month', 'End', '12|/|5|/|2026'],
    ['day', 'ArrowUp', '12|/|6|/|2026'],
    ['day', 'PageUp', '12|/|12|/|2026'],
    ['day', 'PageDown', '12|/|29|/|2026'],
    ['day', 'End', '12|/|31|/|2026'],
    ['day', 'Home', '12|/|1|/|2026'],
    ['year', 'ArrowUp', '12|/|5|/|2027'],
    ['year', 'PageUp', '12|/|5|/|2031'],
    ['year', 'PageDown', '12|/|5|/|2021'],
    ['year', 'Home', '12|/|5|/|1'],
    ['year', 'End', '12|/|5|/|9999'],
  ] as const)('%s %s gives %s', (unit, key, text) => {
    const h = date();
    h.key(unit, key);
    expect(h.text).toBe(text);
    // A key that leaves the number as it is (End on December) emits nothing.
    expect(h.emitted).toHaveLength(text === '12|/|5|/|2026' ? 0 : 1);
  });

  it('wraps inside the unit', () => {
    const h = harness(dateContext({ value: new Date(2026, 11, 31) }));
    h.key('day', 'ArrowUp');
    expect(h.text).toBe('12|/|1|/|2026');
    h.key('month', 'ArrowUp');
    expect(h.text).toBe('1|/|1|/|2026');
    h.key('month', 'ArrowDown');
    expect(h.text).toBe('12|/|1|/|2026');
  });

  it('steps the hours of a 12-hour field with a day period, and the minutes without carrying', () => {
    const h = time({ value: new Date(2026, 11, 5, 11, 59) });
    h.key('hour', 'ArrowUp');
    expect(h.text).toBe('12|:|59| |AM');
    expect(hms(h.state.value)).toBe('0:59:0');
    h.key('minute', 'ArrowUp');
    expect(h.text).toBe('12|:|00| |AM');
    expect(hms(h.state.value)).toBe('0:0:0');
    h.key('minute', 'PageDown');
    expect(h.text).toBe('12|:|45| |AM');
    h.key('hour', 'PageUp');
    expect(h.text).toBe('2|:|45| |AM');
  });

  it('toggles the day period with the arrows and sets its limits with Home and End', () => {
    const h = time();
    h.key('dayPeriod', 'ArrowUp');
    expect(h.text).toBe('2|:|35| |AM');
    h.key('dayPeriod', 'ArrowDown');
    expect(h.text).toBe('2|:|35| |PM');
    h.key('dayPeriod', 'Home');
    expect(h.text).toBe('2|:|35| |AM');
    h.key('dayPeriod', 'End');
    expect(hms(h.state.value)).toBe('14:35:20');
  });

  it('seeds an empty unit: today for the date units, zero for the time units, 12 for a 12-hour hour', () => {
    const d = harness(dateContext());
    d.key('month', 'ArrowDown');
    d.key('day', 'ArrowUp');
    d.key('year', 'ArrowUp');
    expect(d.text).toBe('12|/|5|/|2026');
    const t = harness(timeContext());
    t.key('hour', 'ArrowUp');
    expect(t.text).toBe('12|:|––| |AM');
    t.key('minute', 'ArrowDown');
    expect(t.text).toBe('12|:|00| |AM');
    const t24 = harness(timeContext({ hourCycle: 24 }));
    t24.key('hour', 'ArrowUp');
    expect(t24.text).toBe('00|:|––');
  });

  it('a modified step on a day clips nothing; a step of the year clips February 29', () => {
    const h = harness(dateContext({ value: new Date(2024, 1, 29) }));
    h.key('year', 'PageUp');
    expect(ymd(h.state.value)).toBe('2029-2-28');
  });
});

describe('Backspace and Delete', () => {
  it('removes the last digit; the last digit removed empties the segment', () => {
    const h = date();
    h.key('year', 'Backspace');
    expect(h.text).toBe('12|/|5|/|202');
    expect(ymd(h.state.value)).toBe('202-12-5');
    h.key('year', 'Delete');
    h.key('year', 'Delete');
    h.key('year', 'Delete');
    expect(h.text).toBe('12|/|5|/|yyyy');
    expect(h.state.incomplete).toBe(true);
  });

  it('on an empty segment, Backspace focuses the previous one and Delete does nothing', () => {
    const h = harness(dateContext());
    expect(h.key('day', 'Backspace')).toEqual({ focus: 'month' });
    expect(h.key('day', 'Delete')).toEqual({});
  });

  it('on the first empty segment, Backspace reports the edge', () => {
    expect(harness(dateContext()).key('month', 'Backspace')).toEqual({ edge: 'before-first' });
  });

  it('empties the day period at once', () => {
    const h = time();
    h.key('dayPeriod', 'Backspace');
    expect(h.text).toBe('2|:|35| |AM');
    expect(h.state.numbers.dayPeriod).toBeUndefined();
    expect(h.state.incomplete).toBe(true);
    expect(h.emitted).toEqual([]);
  });
});

describe('typing rules', () => {
  it('moves focus on when no further digit can fit', () => {
    const h = harness(dateContext());
    expect(h.type('month', '1')).toEqual({});
    expect(h.type('month', '2')).toEqual({ focus: 'day' });
    expect(h.type('day', '4')).toEqual({ focus: 'year' });
    expect(h.text).toBe('12|/|4|/|yyyy');
  });

  it('keeps a leading zero as typed text until the next digit', () => {
    const h = harness(dateContext());
    h.type('month', '0');
    expect(h.text).toBe('0|/|dd|/|yyyy');
    expect(h.segments[0]?.isPlaceholder).toBe(false);
    expect(h.state.numbers.month).toBeUndefined();
    expect(h.type('month', '5')).toEqual({ focus: 'day' });
    expect(h.text).toBe('5|/|dd|/|yyyy');
    expect(h.state.numbers.month).toBe(5);
  });

  it('restarts the number when the new one would be above the maximum', () => {
    const h = harness(dateContext());
    h.type('year', '2026');
    h.type('year', '5');
    expect(h.state.numbers.year).toBe(5);
    expect(h.type('day', '4')).toEqual({ focus: 'year' });
    h.focus('day');
    h.type('day', '3');
    h.type('day', '5');
    expect(h.state.numbers.day).toBe(5);
  });

  it('takes four digits for the year and then moves on or reports the edge from the last unit', () => {
    const h = harness(dateContext());
    h.type('year', '202');
    expect(h.effects.at(-1)).toEqual({});
    expect(h.type('year', '6')).toEqual({ edge: 'after-last' });
    expect(h.state.numbers.year).toBe(2026);
  });

  it('limits the day by the month and year that are filled', () => {
    const h = harness(dateContext());
    h.type('month', '2');
    h.type('year', '2024');
    h.focus('day');
    expect(h.type('day', '2').focus).toBeUndefined();
    h.type('day', '9');
    expect(h.state.numbers.day).toBe(29);
    h.type('day', '3');
    expect(h.state.numbers.day).toBe(3);
  });

  it('accepts the digits of the locale and ignores other characters', () => {
    const h = harness(dateContext({ locale: 'fa-IR' }));
    h.type('year', '۱۴۰۵');
    h.type('year', 'x');
    expect(h.state.numbers.year).toBe(1405);
  });

  it('sets the day period from the first letter of its text and ignores other letters', () => {
    const h = time({ value: null });
    h.type('dayPeriod', 'p');
    expect(h.state.numbers.dayPeriod).toBe(1);
    h.type('dayPeriod', 'A');
    expect(h.state.numbers.dayPeriod).toBe(0);
    h.type('dayPeriod', 'z');
    expect(h.state.numbers.dayPeriod).toBe(0);
  });

  it('sets AM when the hour gets its first value and the day period is empty', () => {
    const h = harness(timeContext());
    h.type('hour', '3');
    expect(h.state.numbers.dayPeriod).toBe(0);
    h.type('dayPeriod', 'p');
    h.key('hour', 'ArrowUp');
    expect(h.state.numbers.dayPeriod).toBe(1);
  });

  it('types 24-hour numbers up to 23', () => {
    const h = harness(timeContext({ hourCycle: 24 }));
    expect(h.type('hour', '2')).toEqual({});
    expect(h.type('hour', '4')).toEqual({ focus: 'minute' });
    expect(h.state.numbers.hour).toBe(4);
  });

  it('types several characters of one text in order', () => {
    const h = harness(dateContext());
    h.type('month', '1205');
    expect(h.text).toBe('12|/|5|/|yyyy');
    expect(h.state.focused).toBe('year');
  });
});

describe('a Form field that is read only or disabled', () => {
  const rows = [
    { by: 'read only', state: { readOnly: true }, right: { focus: 'day' }, focused: 'month' },
    { by: 'disabled', state: { disabled: true }, right: {}, focused: null },
  ] as const;

  it.each(rows)('$by: no key and no digit changes or emits the value', ({ state }) => {
    const h = harness(dateContext({ value: VALUE, field: { state } }));
    const start = h.state;
    for (const key of ['ArrowUp', 'Home', 'Backspace', 'Delete'] as const) h.key('month', key);
    h.type('month', '3');
    expect(h.state).toEqual(start);
    expect(h.emitted).toEqual([]);
  });

  it.each(rows)('$by: ArrowRight and focus', ({ state, right, focused }) => {
    const h = harness(dateContext({ value: VALUE, field: { state } }));
    h.focus('month');
    expect(h.state.focused).toBe(focused);
    expect(h.key('month', 'ArrowRight')).toEqual(right);
  });

  it.each(rows)('$by: a value written by the app or a form reset still applies', ({ state }) => {
    const h = harness(dateContext({ value: VALUE, field: { state } }));
    h.send({ type: 'VALUE.SYNC', value: new Date(2027, 0, 2) });
    expect(h.text).toBe('1|/|2|/|2027');
    h.send({ type: 'FORM.RESET', value: VALUE });
    expect(h.text).toBe('12|/|5|/|2026');
  });
});
