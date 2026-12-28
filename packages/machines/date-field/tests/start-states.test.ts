import { describe, expect, it } from 'vitest';
import { dateContext, harness, hms, ymd } from './helpers';

const VALUE = new Date(2026, 11, 5, 14, 35, 20);
const filled = () => harness(dateContext({ value: VALUE }));

describe('the half-filled field (criterion 2)', () => {
  it('empty, value null: a unit gets a value, the segment is filled, incomplete, nothing emitted', () => {
    const h = harness(dateContext());
    h.focus('month');
    h.type('month', '1');
    expect(h.text).toBe('1|/|dd|/|yyyy');
    expect(h.state.incomplete).toBe(true);
    expect(h.state.value).toBeNull();
    expect(h.emitted).toEqual([]);
  });

  it('incomplete, value null: the last empty unit gets a value, the value is emitted, complete', () => {
    const h = harness(dateContext());
    h.type('month', '12');
    h.type('day', '05');
    expect(h.emitted).toEqual([]);
    h.type('year', '2026');
    expect(h.emitted).toHaveLength(1);
    expect(ymd(h.emitted[0]?.value ?? null)).toBe('2026-12-5');
    expect(h.emitted[0]?.reason).toBe('user');
    expect(h.state.incomplete).toBe(false);
  });

  it('complete: a unit changes and the new value is emitted at once, once per key', () => {
    const h = filled();
    h.key('day', 'ArrowUp');
    h.key('day', 'ArrowUp');
    expect(h.emitted.map((emit) => ymd(emit.value))).toEqual(['2026-12-6', '2026-12-7']);
  });

  it('complete: a segment is emptied, the placeholder shows, incomplete, value unchanged, nothing emitted', () => {
    const h = filled();
    h.key('day', 'Backspace');
    expect(h.text).toBe('12|/|dd|/|2026');
    expect(h.state.incomplete).toBe(true);
    expect(h.state.value).toEqual(VALUE);
    expect(h.emitted).toEqual([]);
  });

  it('incomplete with a value: the emptied unit gets a value and the new value is emitted', () => {
    const h = filled();
    h.key('day', 'Backspace');
    h.type('day', '9');
    expect(h.emitted).toHaveLength(1);
    expect(ymd(h.emitted[0]?.value ?? null)).toBe('2026-12-9');
  });

  it('incomplete with a value: every remaining segment emptied emits null', () => {
    const h = filled();
    h.key('day', 'Backspace');
    h.key('month', 'Backspace');
    h.key('month', 'Backspace');
    h.key('year', 'Backspace');
    h.key('year', 'Backspace');
    h.key('year', 'Backspace');
    expect(h.emitted).toEqual([]);
    h.key('year', 'Backspace');
    expect(h.emitted).toEqual([{ value: null, reason: 'user' }]);
    expect(h.state.value).toBeNull();
    expect(h.text).toBe('mm|/|dd|/|yyyy');
  });

  it('incomplete with a value: focus leaves, the segments show the value again, nothing emitted', () => {
    const h = filled();
    h.focus('day');
    h.key('day', 'Backspace');
    h.blur();
    expect(h.text).toBe('12|/|5|/|2026');
    expect(h.state.incomplete).toBe(false);
    expect(h.emitted).toEqual([]);
  });

  it('incomplete, value null: focus leaves, the typed segments stay, still incomplete', () => {
    const h = harness(dateContext());
    h.type('month', '12');
    h.blur();
    expect(h.text).toBe('12|/|dd|/|yyyy');
    expect(h.state.incomplete).toBe(true);
    expect(h.state.value).toBeNull();
    expect(h.emitted).toEqual([]);
  });

  it('a value written from outside shows in the segments and emits nothing; null empties them', () => {
    const h = filled();
    h.send({ type: 'VALUE.SYNC', value: new Date(2025, 0, 2) });
    expect(h.text).toBe('1|/|2|/|2025');
    h.send({ type: 'VALUE.SYNC', value: null });
    expect(h.text).toBe('mm|/|dd|/|yyyy');
    expect(h.emitted).toEqual([]);
  });

  it('a form reset restores the value at mount and emits it with form-reset', () => {
    const h = filled();
    h.key('day', 'ArrowUp');
    h.send({ type: 'FORM.RESET', value: VALUE });
    expect(h.text).toBe('12|/|5|/|2026');
    expect(h.emitted.at(-1)).toEqual({ value: VALUE, reason: 'form-reset' });
    expect(h.emitted.at(-1)?.value).not.toBe(VALUE);
  });

  it('a form reset to an equal time emits nothing and shows the value again', () => {
    const h = harness(dateContext({ value: new Date(VALUE) }));
    h.key('day', 'Backspace');
    h.send({ type: 'FORM.RESET', value: VALUE });
    expect(h.text).toBe('12|/|5|/|2026');
    expect(h.state.incomplete).toBe(false);
    expect(h.emitted).toEqual([]);
  });

  it('a form reset of an empty field that is empty at mount emits nothing and clears half-typed segments', () => {
    const h = harness(dateContext());
    h.type('month', '12');
    h.send({ type: 'FORM.RESET', value: null });
    expect(h.text).toBe('mm|/|dd|/|yyyy');
    expect(h.state.incomplete).toBe(false);
    expect(h.emitted).toEqual([]);
  });

  it('a form reset to another time of the same day emits', () => {
    const h = filled();
    const morning = new Date(2026, 11, 5, 8, 0, 0);
    h.send({ type: 'FORM.RESET', value: morning });
    expect(h.emitted).toEqual([{ value: morning, reason: 'form-reset' }]);
  });

  it('a month change moves a day beyond the month length to its last day in the same change', () => {
    const h = harness(dateContext({ value: new Date(2026, 0, 31) }));
    h.type('month', '2');
    expect(h.text).toBe('2|/|28|/|2026');
    expect(h.emitted).toHaveLength(1);
    expect(ymd(h.emitted[0]?.value ?? null)).toBe('2026-2-28');
  });

  it('a year change moves February 29 to the 28th', () => {
    const h = harness(dateContext({ value: new Date(2024, 1, 29) }));
    h.key('year', 'ArrowUp');
    expect(ymd(h.emitted[0]?.value ?? null)).toBe('2025-2-28');
  });

  it('a disabled field handles no key, no text and no focus', () => {
    const h = harness(dateContext({ value: VALUE, disabled: true }));
    h.focus('day');
    h.key('day', 'ArrowUp');
    h.type('day', '9');
    expect(h.text).toBe('12|/|5|/|2026');
    expect(h.state.focused).toBeNull();
    expect(h.effects.every((effect) => Object.keys(effect).length === 0)).toBe(true);
  });

  it('a read-only field edits nothing but Left and Right still move focus', () => {
    const h = harness(dateContext({ value: VALUE, readOnly: true }));
    h.key('day', 'ArrowUp');
    h.type('day', '9');
    h.key('day', 'Backspace');
    expect(h.text).toBe('12|/|5|/|2026');
    expect(h.emitted).toEqual([]);
    expect(h.key('day', 'ArrowRight')).toEqual({ focus: 'year' });
  });

  it('the emitted object is a new Date, never the one of the state', () => {
    const h = filled();
    h.key('day', 'ArrowUp');
    expect(h.emitted[0]?.value).not.toBe(h.state.value);
    expect(hms(h.emitted[0]?.value ?? null)).toBe('14:35:20');
  });
});
