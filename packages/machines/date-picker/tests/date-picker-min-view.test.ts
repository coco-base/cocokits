import { describe, expect, it } from 'vitest';
import { createSegmentedFieldState, getFieldSegments } from '../../date-field';
import { transitionCalendar, type CalendarState } from '../../calendar';
import { getInvalidReasons } from '../date-picker-validity';
import { getFieldContext, getPeriodStart, type DatePickerContext } from '../index';
import { PickerHarness, pickerContext, ymd } from './helpers';

const OLD = new Date(2026, 10, 20, 9, 30);

const time = (date: Date): string => `${String(date.getHours())}:${String(date.getMinutes())}`;

const unitsOf = (context: DatePickerContext): string[] =>
  getFieldSegments(createSegmentedFieldState(getFieldContext(context, 'start')), getFieldContext(context, 'start'))
    .filter((segment) => segment.type !== 'literal')
    .map((segment) => segment.type);

interface Row {
  readonly name: string;
  readonly context: Partial<DatePickerContext>;
  readonly unit: 'month' | 'year';
  readonly text: string;
  readonly reported: string;
  readonly reasons: readonly string[];
}

const rows: readonly Row[] = [
  { name: 'a', context: { minView: 'month' }, unit: 'month', text: '12', reported: '2026-12-1', reasons: [] },
  {
    name: 'b: Dec partly inside min',
    context: { minView: 'month', min: new Date(2026, 11, 15) },
    unit: 'month',
    text: '12',
    reported: '2026-12-15',
    reasons: [],
  },
  {
    name: 'c: max inside Dec',
    context: { minView: 'month', max: new Date(2026, 11, 15) },
    unit: 'month',
    text: '12',
    reported: '2026-12-1',
    reasons: [],
  },
  {
    name: 'd: wholly before min',
    context: { minView: 'month', min: new Date(2026, 11, 15) },
    unit: 'month',
    text: '11',
    reported: '2026-11-1',
    reasons: ['before-min'],
  },
  {
    name: 'e: year',
    context: { minView: 'year', min: new Date(2027, 5, 30) },
    unit: 'year',
    text: '2027',
    reported: '2027-6-30',
    reasons: [],
  },
  {
    name: 'f: fa-IR',
    context: { minView: 'month', locale: 'fa-IR' },
    unit: 'month',
    text: '1',
    reported: '2026-3-21',
    reasons: [],
  },
];

describe('minView on the Date picker (criterion 44)', () => {
  it('shows the units of the view and coarser', () => {
    expect(unitsOf(pickerContext())).toEqual(['month', 'day', 'year']);
    expect(unitsOf(pickerContext({ minView: 'month' }))).toEqual(['month', 'year']);
    expect(unitsOf(pickerContext({ minView: 'year' }))).toEqual(['year']);
  });

  it.each(rows)('a typed period reports its first day: $name', (row) => {
    const harness = new PickerHarness(pickerContext({ ...row.context, value: OLD }));
    harness.type('start', row.unit, row.text);
    const reported = harness.reports.at(-1) as Date;
    expect(ymd(reported)).toBe(row.reported);
    expect(time(reported)).toBe('9:30');
    expect(getInvalidReasons({ ...harness.context })).toEqual(row.reasons);
  });

  it('a typed period equals a pick of that period in the Calendar', () => {
    const min = new Date(2026, 11, 15);
    const harness = new PickerHarness(pickerContext({ minView: 'month', min, value: OLD }));
    harness.type('start', 'month', '12');
    const calendar: CalendarState = {
      id: 'cal',
      selection: 'single',
      locale: 'en-US',
      today: OLD,
      minView: 'month',
      min,
      value: OLD,
      focusedDate: OLD,
    };
    const picked = transitionCalendar(calendar, {
      type: 'CELL.CLICK',
      date: new Date(2026, 11, 1),
      event: new Event('x'),
    });
    expect((harness.reports.at(-1) as Date).getTime()).toBe((picked.value as Date).getTime());
  });

  it('the hidden input holds the reported day', () => {
    const harness = new PickerHarness(pickerContext({ minView: 'month', value: OLD }));
    harness.type('start', 'month', '12');
    expect(harness.facts().formInputs[0]?.values).toEqual(['2026-12-01']);
  });

  it('shows a value from the parent by its period and does not rewrite it', () => {
    const context = pickerContext({ minView: 'month', value: new Date(2026, 11, 20) });
    const field = getFieldContext(context, 'start');
    const text = getFieldSegments(createSegmentedFieldState(field), field).map((segment) => segment.text);
    expect(text.join('')).toBe('12/2026');
    expect(ymd(getPeriodStart(pickerContext({ minView: 'day' }), context.value as Date))).toBe('2026-12-20');
  });

  it('does not read the blocking function or dayConfig', () => {
    const context = pickerContext({
      minView: 'month',
      value: new Date(2026, 11, 1),
      isDateUnavailable: () => true,
      dayConfig: () => ({ unavailable: true }),
    });
    expect(getInvalidReasons(context)).toEqual([]);
    expect(getInvalidReasons({ ...context, minView: 'day' })).toEqual(['unavailable']);
  });
});
