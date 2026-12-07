import { describe, expect, it } from 'vitest';
import { PickerHarness, pickerContext, ymd } from './helpers';

const VALUE = new Date(2026, 11, 5, 14, 35, 20);
const filled = () => new PickerHarness(pickerContext({ value: VALUE }));
const empty = () => new PickerHarness(pickerContext());

describe('the half-filled Date picker field through the picker machine (criterion 2)', () => {
  it('empty, value null: a unit gets a value, incomplete, nothing reported', () => {
    const h = empty();
    h.focus('start', 'month');
    h.type('start', 'month', '1');
    expect(h.text('start')).toBe('1|/|dd|/|yyyy');
    expect(h.facts().incomplete).toBe(true);
    expect(h.value).toBeNull();
    expect(h.reports).toEqual([]);
  });

  it('incomplete, value null: the last empty unit gets a value, the value is reported', () => {
    const h = empty();
    h.type('start', 'month', '12');
    h.type('start', 'day', '05');
    expect(h.reports).toEqual([]);
    h.type('start', 'year', '2026');
    expect(h.reports.map((value) => ymd(value as Date))).toEqual(['2026-12-5']);
    expect(h.facts()).toMatchObject({ incomplete: false, filled: true });
  });

  it('complete: a unit changes and the new value is reported at once, once per key', () => {
    const h = filled();
    h.key('start', 'day', 'ArrowUp');
    h.key('start', 'day', 'ArrowUp');
    expect(h.reports.map((value) => ymd(value as Date))).toEqual(['2026-12-6', '2026-12-7']);
  });

  it('complete: a segment is emptied, incomplete, value unchanged, nothing reported', () => {
    const h = filled();
    h.key('start', 'day', 'Backspace');
    expect(h.text('start')).toBe('12|/|dd|/|2026');
    expect(h.facts()).toMatchObject({ incomplete: true, filled: true });
    expect(h.value).toEqual(VALUE);
    expect(h.reports).toEqual([]);
  });

  it('incomplete with a value: the emptied unit gets a value and the new value is reported', () => {
    const h = filled();
    h.key('start', 'day', 'Backspace');
    h.type('start', 'day', '9');
    expect(h.reports.map((value) => ymd(value as Date))).toEqual(['2026-12-9']);
  });

  it('incomplete with a value: every segment emptied reports null', () => {
    const h = filled();
    h.empty('start');
    expect(h.reports).toEqual([null]);
    expect(h.text('start')).toBe('mm|/|dd|/|yyyy');
    expect(h.facts()).toMatchObject({ incomplete: false, filled: false });
  });

  it('incomplete with a value: focus leaves, the segments show the value again, nothing reported', () => {
    const h = filled();
    h.focus('start', 'day');
    h.key('start', 'day', 'Backspace');
    h.leave();
    expect(h.text('start')).toBe('12|/|5|/|2026');
    expect(h.facts().incomplete).toBe(false);
    expect(h.reports).toEqual([]);
  });

  it('incomplete, value null: focus leaves, the typed segments stay', () => {
    const h = empty();
    h.type('start', 'month', '12');
    h.leave();
    expect(h.text('start')).toBe('12|/|dd|/|yyyy');
    expect(h.facts().incomplete).toBe(true);
    expect(h.reports).toEqual([]);
  });

  it('a value written from outside shows in the segments and reports nothing; null empties them', () => {
    const h = filled();
    h.show(new Date(2025, 0, 2));
    expect(h.text('start')).toBe('1|/|2|/|2025');
    h.show(null);
    expect(h.text('start')).toBe('mm|/|dd|/|yyyy');
    expect(h.reports).toEqual([]);
  });

  it('a form reset restores the value at mount and reports it', () => {
    const h = filled();
    h.key('start', 'day', 'ArrowUp');
    h.reset(VALUE);
    expect(h.text('start')).toBe('12|/|5|/|2026');
    expect(h.reports.at(-1)).toBe(VALUE);
  });
});
