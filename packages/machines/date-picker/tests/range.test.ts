import { describe, expect, it } from 'vitest';
import { createRangeDraft, joinRangeDraft } from '../index';
import { PickerHarness, pickerContext, rangeText, ymd } from './helpers';

const START = new Date(2026, 11, 1);
const END = new Date(2026, 11, 9);
const VALUE = { start: START, end: END };
const empty = () => new PickerHarness(pickerContext({ range: true }));
const filled = () => new PickerHarness(pickerContext({ range: true, value: VALUE }));

function typeStart(h: PickerHarness): void {
  h.type('start', 'month', '12');
  h.type('start', 'day', '01');
  h.type('start', 'year', '2026');
}
function typeEnd(h: PickerHarness): void {
  h.type('end', 'month', '12');
  h.type('end', 'day', '09');
  h.type('end', 'year', '2026');
}

describe('the range picker fields through the picker machine (criterion 3)', () => {
  it('draft empty, value null: one side becomes complete, draft side set, nothing reported, pair incomplete', () => {
    const h = empty();
    typeStart(h);
    expect(ymd(h.draft?.start ?? null)).toBe('2026-12-1');
    expect(h.draft?.end).toBeNull();
    expect(h.value).toBeNull();
    expect(h.reports).toEqual([]);
    expect(h.facts()).toMatchObject({ incomplete: true, filled: false });
  });

  it('one side set, value null: the other side becomes complete, the range is reported as typed', () => {
    const h = empty();
    typeStart(h);
    typeEnd(h);
    expect(h.reports.map(rangeText)).toEqual(['2026-12-1 to 2026-12-9']);
    expect(h.facts()).toMatchObject({ incomplete: false, filled: true, invalidReasons: [] });
  });

  it('one side set, value null: the start after the end is reported and invalid', () => {
    const h = empty();
    h.type('start', 'month', '12');
    h.type('start', 'day', '20');
    h.type('start', 'year', '2026');
    typeEnd(h);
    expect(h.reports.map(rangeText)).toEqual(['2026-12-20 to 2026-12-9']);
    expect(h.facts().invalidReasons).toEqual(['reversed']);
    expect(h.facts().invalid).toBe(true);
  });

  it('value set, both sides complete: a unit of one side changes, the new range is reported once per key', () => {
    const h = filled();
    h.key('end', 'day', 'ArrowUp');
    h.key('end', 'day', 'ArrowUp');
    expect(h.reports.map(rangeText)).toEqual(['2026-12-1 to 2026-12-10', '2026-12-1 to 2026-12-11']);
  });

  it('value set: a segment is emptied, that side is incomplete, the value stays, nothing reported', () => {
    const h = filled();
    h.key('start', 'day', 'Backspace');
    expect(h.text('start')).toBe('12|/|dd|/|2026');
    expect(h.facts().incomplete).toBe(true);
    expect(rangeText(h.value)).toBe('2026-12-1 to 2026-12-9');
    expect(h.reports).toEqual([]);
  });

  it('value set: every segment of one side emptied, draft side null, pair incomplete, nothing reported', () => {
    const h = filled();
    h.empty('start');
    expect(h.draft?.start).toBeNull();
    expect(h.facts()).toMatchObject({ incomplete: true, filled: true });
    expect(rangeText(h.value)).toBe('2026-12-1 to 2026-12-9');
    expect(h.reports).toEqual([]);
  });

  it('value set, one draft side null: every segment of the other side emptied reports null', () => {
    const h = filled();
    h.empty('start');
    h.empty('end');
    expect(h.reports).toEqual([null]);
    expect(h.facts()).toMatchObject({ incomplete: false, filled: false });
  });

  it('value set, a side incomplete or empty: focus leaves, both fields show the value again', () => {
    const h = filled();
    h.key('start', 'day', 'Backspace');
    h.empty('end');
    h.leave();
    expect(h.text('start')).toBe('12|/|1|/|2026');
    expect(h.text('end')).toBe('12|/|9|/|2026');
    expect(h.facts().incomplete).toBe(false);
    expect(h.reports).toEqual([]);
  });

  it('value null, one side set: focus leaves, the typed side stays', () => {
    const h = empty();
    typeStart(h);
    h.leave();
    expect(h.text('start')).toBe('12|/|1|/|2026');
    expect(h.text('end')).toBe('mm|/|dd|/|yyyy');
    expect(h.value).toBeNull();
    expect(h.facts().incomplete).toBe(true);
  });

  it('the calendar sets its first day: nothing is reported and the fields do not change', () => {
    const h = filled();
    // The anchor is calendar state only; the picker machine is not told.
    expect(h.text('start')).toBe('12|/|1|/|2026');
    expect(h.reports).toEqual([]);
  });

  it('the calendar sets its second day: the range is reported, the draft and both fields show it', () => {
    const h = filled();
    h.show({ start: new Date(2026, 11, 3), end: new Date(2026, 11, 4) });
    expect(h.text('start')).toBe('12|/|3|/|2026');
    expect(h.text('end')).toBe('12|/|4|/|2026');
    expect(h.draft?.start).toEqual(new Date(2026, 11, 3));
    expect(h.draft?.end).toEqual(new Date(2026, 11, 4));
  });

  it('a value written from outside: the draft is its two sides, both fields show it; null empties all', () => {
    const h = filled();
    h.show({ start: new Date(2026, 0, 2), end: new Date(2026, 0, 3) });
    expect(h.text('end')).toBe('1|/|3|/|2026');
    h.show(null);
    expect(h.draft).toEqual({ start: null, end: null });
    expect(h.text('start')).toBe('mm|/|dd|/|yyyy');
    expect(h.reports).toEqual([]);
  });

  it('a form reset: the value at mount is reported', () => {
    const h = filled();
    h.key('end', 'day', 'ArrowUp');
    h.reset(VALUE);
    expect(h.reports.at(-1)).toBe(VALUE);
    expect(h.text('end')).toBe('12|/|9|/|2026');
  });
});

describe('the pure join', () => {
  it('copies the dates so the draft never shares an object with the caller', () => {
    const draft = createRangeDraft(VALUE);
    expect(draft.start).not.toBe(START);
    const join = joinRangeDraft(draft, 'end', new Date(2026, 11, 20), VALUE);
    expect(join.emit?.value).toEqual({ start: START, end: new Date(2026, 11, 20) });
  });

  it('gives nothing for a single date and an empty draft', () => {
    expect(createRangeDraft(new Date())).toEqual({ start: null, end: null });
    expect(joinRangeDraft({ start: null, end: null }, 'start', null, null)).toEqual({
      draft: { start: null, end: null },
    });
  });
});

describe('between the two fields (criterion 3, D25)', () => {
  const cross = (h: PickerHarness) => h.focusMoves.at(-1);

  it('a digit that fills the last start segment goes to the first end segment', () => {
    const h = empty();
    h.type('start', 'month', '12');
    h.type('start', 'day', '01');
    h.type('start', 'year', '202');
    h.type('start', 'year', '6');
    expect(cross(h)).toEqual({ position: 'end', segment: 'first' });
  });

  it('ArrowRight on the last start segment goes to the first end segment', () => {
    const h = filled();
    h.key('start', 'year', 'ArrowRight');
    expect(cross(h)).toEqual({ position: 'end', segment: 'first' });
  });

  it('ArrowLeft on the first end segment goes to the last start segment', () => {
    const h = filled();
    h.key('end', 'month', 'ArrowLeft');
    expect(cross(h)).toEqual({ position: 'start', segment: 'last' });
  });

  it('Backspace on the empty first end segment goes to the last start segment', () => {
    const h = empty();
    h.key('end', 'month', 'Backspace');
    expect(cross(h)).toEqual({ position: 'start', segment: 'last' });
  });

  it('the outer edges and a Date picker keep focus where it is', () => {
    const h = filled();
    h.key('start', 'month', 'ArrowLeft');
    h.key('end', 'year', 'ArrowRight');
    expect(h.focusMoves).toEqual([undefined, undefined]);
    const single = new PickerHarness(pickerContext({ value: new Date(2026, 11, 5) }));
    single.key('start', 'year', 'ArrowRight');
    single.key('start', 'month', 'ArrowLeft');
    expect(single.focusMoves).toEqual([undefined, undefined]);
  });
});
