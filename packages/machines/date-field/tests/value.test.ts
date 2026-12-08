import { describe, expect, it } from 'vitest';
import { getSegmentedFieldFacts } from '../segmented-field-view';
import type { SegmentedFieldContext } from '../segmented-field.types';
import { dateContext, harness, lastValue, hms, timeContext, TODAY, ymd } from './helpers';

describe('the value of the Date field (criterion 4)', () => {
  it('keeps the time of the current value', () => {
    const h = harness(dateContext({ value: new Date(2026, 11, 5, 14, 35, 20) }));
    h.type('day', '9');
    const value = h.emitted[0]?.value ?? null;
    expect(ymd(value)).toBe('2026-12-9');
    expect(hms(value)).toBe('14:35:20');
  });

  it('starts at 00:00 local from null', () => {
    const h = harness(dateContext());
    h.type('month', '12');
    h.type('day', '09');
    h.type('year', '2026');
    expect(hms(h.emitted[0]?.value ?? null)).toBe('0:0:0');
  });

  it('keeps year 20 as year 20, not 1920', () => {
    const h = harness(dateContext({ value: new Date(2026, 11, 5, 14, 35, 20) }));
    h.type('year', '20');
    const value = lastValue(h);
    expect(value.getFullYear()).toBe(20);
    expect(ymd(value)).toBe('20-12-5');
    expect(hms(value)).toBe('14:35:20');
  });

  it('emits at each key of a year typed into a complete field', () => {
    const h = harness(dateContext({ value: new Date(2026, 11, 5) }));
    for (const digit of '2026') h.type('year', digit);
    expect(h.emitted.map((emit) => emit.value?.getFullYear())).toEqual([2, 20, 202, 2026]);
  });

  it('gives null when every segment is cleared, so the time is gone too', () => {
    const h = harness(dateContext({ value: new Date(2026, 11, 5, 14, 35) }));
    for (const unit of ['month', 'day'] as const) h.key(unit, 'Backspace');
    for (let i = 0; i < 4; i += 1) h.key('month', 'Backspace');
    for (let i = 0; i < 4; i += 1) h.key('year', 'Backspace');
    expect(h.emitted.at(-1)).toEqual({ value: null, reason: 'user' });
  });
});

describe('the value of the Time field (criterion 4)', () => {
  it('keeps the date and the seconds the field does not show', () => {
    const h = harness(timeContext({ value: new Date(2026, 11, 5, 14, 35, 20, 500) }));
    h.type('minute', '10');
    const value = lastValue(h);
    expect(ymd(value)).toBe('2026-12-5');
    expect(hms(value)).toBe('14:10:20');
    expect(value.getMilliseconds()).toBe(500);
  });

  it('uses the day the event passes from null, with seconds 0', () => {
    const h = harness(timeContext());
    h.type('hour', '09');
    h.type('minute', '05');
    h.type('dayPeriod', 'p');
    const value = lastValue(h);
    expect(ymd(value)).toBe(ymd(TODAY));
    expect(hms(value)).toBe('21:5:0');
  });

  it('reads 12 AM as hour 0 and 12 PM as hour 12', () => {
    const h = harness(timeContext({ value: new Date(2026, 11, 5, 9, 0) }));
    h.type('hour', '12');
    expect(h.state.value?.getHours()).toBe(0);
    h.type('dayPeriod', 'p');
    expect(h.state.value?.getHours()).toBe(12);
  });

  it('shows the seconds at second granularity and writes them', () => {
    const h = harness(timeContext({ granularity: 'second', hourCycle: 24, value: new Date(2026, 11, 5, 1, 2, 3) }));
    expect(h.text).toBe('01|:|02|:|03');
    h.type('second', '45');
    expect(hms(h.state.value)).toBe('1:2:45');
  });
});

describe('min and max (criterion 6)', () => {
  const facts = (context: SegmentedFieldContext, value: Date | null) =>
    getSegmentedFieldFacts(harness({ ...context, value }).state, { ...context, value });

  it('a complete value outside the range is still emitted, and the field counts as invalid', () => {
    const context = dateContext({ min: new Date(2026, 0, 1), max: new Date(2026, 11, 31) });
    const h = harness(context);
    h.type('month', '1');
    h.type('day', '05');
    h.type('year', '2027');
    expect(h.emitted).toHaveLength(1);
    expect(getSegmentedFieldFacts(h.state, context).outOfRange).toBe(true);
  });

  it('compares the calendar day of the Date field and takes ISO text', () => {
    const context = dateContext({ min: '2026-12-05', max: '2026-12-05' });
    expect(facts(context, new Date(2026, 11, 5, 23, 59)).outOfRange).toBe(false);
    expect(facts(context, new Date(2026, 11, 6)).outOfRange).toBe(true);
    expect(facts(context, new Date(2026, 11, 4, 23, 59)).outOfRange).toBe(true);
    expect(facts(context, null).outOfRange).toBe(false);
  });

  it('compares the time of day of the Time field and accepts HH:mm and HH:mm:ss', () => {
    const context = timeContext({ min: '09:00', max: '17:00:30' });
    expect(facts(context, new Date(2030, 0, 1, 9, 0)).outOfRange).toBe(false);
    expect(facts(context, new Date(1999, 5, 1, 8, 59, 59)).outOfRange).toBe(true);
    expect(facts(context, new Date(2026, 0, 1, 17, 0, 30)).outOfRange).toBe(false);
    expect(facts(context, new Date(2026, 0, 1, 17, 0, 31)).outOfRange).toBe(true);
    expect(facts(timeContext({ min: new Date(2000, 0, 1, 10, 0) }), new Date(2026, 0, 1, 9, 0)).outOfRange).toBe(true);
  });
});

describe('the hidden input text', () => {
  it('is YYYY-MM-DD, HH:mm, HH:mm:ss and empty for null', () => {
    const value = new Date(2026, 11, 5, 14, 35, 7);
    expect(facts(dateContext(), value)).toBe('2026-12-05');
    expect(facts(timeContext(), value)).toBe('14:35');
    expect(facts(timeContext({ granularity: 'second' }), value)).toBe('14:35:07');
    expect(facts(dateContext(), null)).toBe('');
    const early = new Date(2000, 0, 2);
    early.setFullYear(20);
    expect(facts(dateContext(), early)).toBe('0020-01-02');
  });

  function facts(context: SegmentedFieldContext, value: Date | null): string {
    return getSegmentedFieldFacts(harness({ ...context, value }).state, context).hiddenInputText;
  }
});
