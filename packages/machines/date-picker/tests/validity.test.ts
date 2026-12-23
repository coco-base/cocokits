import { describe, expect, it } from 'vitest';
import { transitionCalendar } from '../../calendar';
import { getInvalidReasons } from '../date-picker-validity';
import { getDatePickerFacts, type DatePickerContext } from '../index';
import { PickerHarness, pickerContext, ymd } from './helpers';

const DAY = new Date(2026, 11, 10);
const weekendBlocked = (date: Date): boolean => date.getDay() === 0 || date.getDay() === 6;

describe('valid or not (criterion 5)', () => {
  const cases: readonly { name: string; context: Partial<DatePickerContext>; reasons: string[] }[] = [
    { name: 'before min', context: { value: DAY, min: '2026-12-11' }, reasons: ['before-min'] },
    { name: 'after max', context: { value: DAY, max: new Date(2026, 11, 9) }, reasons: ['after-max'] },
    {
      name: 'blocked by the function',
      context: { value: new Date(2026, 11, 12), isDateUnavailable: weekendBlocked },
      reasons: ['unavailable'],
    },
    {
      name: 'blocked by dayConfig',
      context: { value: DAY, dayConfig: (day) => (day.iso === '2026-12-10' ? { unavailable: true } : undefined) },
      reasons: ['unavailable'],
    },
    {
      name: 'range reversed',
      context: { range: true, value: { start: new Date(2026, 11, 9), end: new Date(2026, 11, 3) } },
      reasons: ['reversed'],
    },
    {
      name: 'range over a blocked day, flag off',
      context: {
        range: true,
        value: { start: new Date(2026, 11, 4), end: new Date(2026, 11, 7) },
        isDateUnavailable: weekendBlocked,
      },
      reasons: ['contains-unavailable'],
    },
    {
      name: 'range over a blocked day, flag on',
      context: {
        range: true,
        value: { start: new Date(2026, 11, 4), end: new Date(2026, 11, 7) },
        isDateUnavailable: weekendBlocked,
        allowNonContiguousRanges: true,
      },
      reasons: [],
    },
  ];

  it.each(cases)('$name: the invalid fact, and the value is still reported', ({ context, reasons }) => {
    const full = pickerContext(context);
    expect(getInvalidReasons(full)).toEqual(reasons);
    expect(getDatePickerFacts([], full.range ? { start: null, end: null } : null, full)).toMatchObject({
      invalid: reasons.length > 0,
      invalidReasons: reasons,
    });
    const h = new PickerHarness(pickerContext({ ...context, value: null }));
    if (full.range) {
      const value = full.value as { start: Date; end: Date };
      h.show(null);
      h.type('start', 'month', String(value.start.getMonth() + 1));
      h.type('start', 'day', String(value.start.getDate()).padStart(2, '0'));
      h.type('start', 'year', '2026');
      h.type('end', 'month', String(value.end.getMonth() + 1));
      h.type('end', 'day', String(value.end.getDate()).padStart(2, '0'));
      h.type('end', 'year', '2026');
      expect(h.reports).toHaveLength(1);
    } else {
      h.type('start', 'month', '12');
      h.type('start', 'day', String((full.value as Date).getDate()));
      h.type('start', 'year', '2026');
      expect(h.reports.map((value) => ymd(value as Date))).toEqual([ymd(full.value as Date)]);
    }
    expect(h.facts().invalidReasons).toEqual(reasons);
  });

  it('has no reason for no value, a valid day and the bounds themselves', () => {
    expect(getInvalidReasons(pickerContext())).toEqual([]);
    expect(getInvalidReasons(pickerContext({ value: DAY, min: DAY, max: '2026-12-10' }))).toEqual([]);
  });

  it('reads the day, not the time, against the bounds', () => {
    const late = new Date(2026, 11, 10, 23, 59);
    expect(getInvalidReasons(pickerContext({ value: late, max: '2026-12-10' }))).toEqual([]);
  });

  it('lists a reason once when both ends of a range have it', () => {
    const value = { start: new Date(2026, 11, 1), end: new Date(2026, 11, 2) };
    expect(getInvalidReasons(pickerContext({ range: true, value, min: '2026-12-05' }))).toEqual(['before-min']);
  });
});

describe('a calendar pick keeps the time (criterion 4)', () => {
  const click = (value: Date | { start: Date; end: Date } | null, date: Date, anchor?: Date) =>
    transitionCalendar(
      {
        id: 'c',
        selection: value instanceof Date || value === null ? 'single' : 'range',
        locale: 'en-US',
        value,
        focusedDate: date,
        anchor,
      },
      { type: 'CELL.CLICK', date, event: new Event('click') },
    );
  const time = (date: Date): string =>
    `${String(date.getHours())}:${String(date.getMinutes())}:${String(date.getSeconds())}`;

  it('keeps 14:35:20 when another day is picked', () => {
    const picked = click(new Date(2026, 11, 5, 14, 35, 20), new Date(2026, 11, 12)).value;
    expect(picked instanceof Date && [ymd(picked), time(picked)]).toEqual(['2026-12-12', '14:35:20']);
  });

  it('gives 00:00 from no value', () => {
    const picked = click(null, new Date(2026, 11, 12)).value;
    expect(picked instanceof Date && time(picked)).toBe('0:0:0');
  });

  it('keeps the time of each end of a range', () => {
    const value = { start: new Date(2026, 11, 1, 9, 5, 0), end: new Date(2026, 11, 3, 17, 45, 30) };
    const first = click(value, new Date(2026, 11, 8));
    const anchor = first.anchor ?? undefined;
    const second = transitionCalendar(
      { id: 'c', selection: 'range', locale: 'en-US', value, focusedDate: new Date(2026, 11, 8), anchor },
      { type: 'CELL.CLICK', date: new Date(2026, 11, 10), event: new Event('click') },
    ).value;
    expect(second && !(second instanceof Date) && [time(second.start), time(second.end)]).toEqual([
      '9:5:0',
      '17:45:30',
    ]);
  });
});
