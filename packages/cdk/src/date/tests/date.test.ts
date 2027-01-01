import { DateFormatter } from '@internationalized/date';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CACHE_LIMIT } from '../../cache-key';
import {
  coerceDate,
  createCalendarDate,
  createTime,
  formatDate,
  formatDateToParts,
  getMonthGrid,
  isOutOfBounds,
  isSameDateValue,
  isWeekend,
  toCalendarDate,
  toLocaleCalendar,
  toTime,
  today,
  withDatePart,
  withTimePart,
} from '../index';

vi.mock('@internationalized/date', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@internationalized/date')>();
  return {
    ...actual,
    DateFormatter: vi.fn(function (...args: ConstructorParameters<typeof actual.DateFormatter>) {
      return new actual.DateFormatter(...args);
    }),
  };
});

const originalTz = process.env['TZ'];
afterAll(() => {
  if (originalTz === undefined) delete process.env['TZ'];
  else process.env['TZ'] = originalTz;
});

const day = (value: readonly number[]) => createCalendarDate(value[0] ?? 0, value[1] ?? 0, value[2] ?? 0);
const parts = (date: Date) => [
  date.getFullYear(),
  date.getMonth() + 1,
  date.getDate(),
  date.getHours(),
  date.getMinutes(),
  date.getSeconds(),
  date.getMilliseconds(),
];

describe.each(['Europe/Berlin', 'America/New_York'])('date parts in %s', (zone) => {
  beforeEach(() => {
    process.env['TZ'] = zone;
  });

  it('withDatePart keeps the time of the target', () => {
    const target = new Date(2024, 0, 15, 13, 45, 12, 345);
    const result = withDatePart(target, createCalendarDate(2025, 7, 4));
    expect(parts(result)).toEqual([2025, 7, 4, 13, 45, 12, 345]);
    expect(parts(target)).toEqual([2024, 1, 15, 13, 45, 12, 345]);
    expect(result).not.toBe(target);
  });

  it('withDatePart with a null target gives 00:00:00.000', () => {
    expect(parts(withDatePart(null, createCalendarDate(2025, 7, 4)))).toEqual([2025, 7, 4, 0, 0, 0, 0]);
  });

  it('withDatePart takes the day of a Persian date', () => {
    const persian = toLocaleCalendar(createCalendarDate(2025, 3, 21), 'fa-IR');
    expect(parts(withDatePart(new Date(2020, 0, 1, 8), persian)).slice(0, 4)).toEqual([2025, 3, 21, 8]);
  });

  it('withTimePart keeps the day of the target', () => {
    const target = new Date(2024, 5, 20, 1, 2, 3, 4);
    const result = withTimePart(target, createTime(23, 59, 58, 999));
    expect(parts(result)).toEqual([2024, 6, 20, 23, 59, 58, 999]);
    expect(parts(target)).toEqual([2024, 6, 20, 1, 2, 3, 4]);
  });

  it('withTimePart with a null target uses today', () => {
    const result = withTimePart(null, createTime(9, 30));
    const now = new Date();
    expect(parts(result).slice(0, 3)).toEqual([now.getFullYear(), now.getMonth() + 1, now.getDate()]);
    expect(parts(result).slice(3)).toEqual([9, 30, 0, 0]);
  });
});

describe('DST gap', () => {
  it('Berlin: 02:30 on 2024-03-31 does not exist and moves forward', () => {
    process.env['TZ'] = 'Europe/Berlin';
    const result = withTimePart(new Date(2024, 2, 31, 12), createTime(2, 30));
    expect(parts(result)).toEqual([2024, 3, 31, 3, 30, 0, 0]);
  });

  it('New York: moving the day onto the gap day moves the time forward', () => {
    process.env['TZ'] = 'America/New_York';
    const result = withDatePart(new Date(2024, 2, 9, 2, 30), createCalendarDate(2024, 3, 10));
    expect(parts(result)).toEqual([2024, 3, 10, 3, 30, 0, 0]);
  });
});

describe('coerceDate', () => {
  it('a date-only string is local midnight', () => {
    process.env['TZ'] = 'America/New_York';
    expect(parts(coerceDate('2024-06-20') ?? new Date(NaN))).toEqual([2024, 6, 20, 0, 0, 0, 0]);
  });

  it('a date-time without offset is local', () => {
    process.env['TZ'] = 'America/New_York';
    expect(parts(coerceDate('2024-06-20T10:11:12') ?? new Date(NaN))).toEqual([2024, 6, 20, 10, 11, 12, 0]);
  });

  it('a date-time with Z or an offset is that instant', () => {
    expect(coerceDate('2024-06-20T10:00:00Z')?.toISOString()).toBe('2024-06-20T10:00:00.000Z');
    expect(coerceDate('2024-06-20T10:00:00+02:00')?.toISOString()).toBe('2024-06-20T08:00:00.000Z');
  });

  it('a date-time on a leap day is that local time', () => {
    process.env['TZ'] = 'America/New_York';
    expect(parts(coerceDate('2024-02-29T10:00') ?? new Date(NaN))).toEqual([2024, 2, 29, 10, 0, 0, 0]);
  });

  it('a date-only string of year 50 is local midnight of year 50', () => {
    const date = coerceDate('0050-01-01');
    expect([date?.getFullYear(), date?.getMonth(), date?.getDate()]).toEqual([50, 0, 1]);
    expect([date?.getHours(), date?.getMinutes(), date?.getSeconds()]).toEqual([0, 0, 0]);
  });

  it.each([
    // 2 April has a midnight in 2024, but had none in 2000
    { zone: 'America/Havana', value: '2024-04-02', expected: [2024, 4, 2, 0, 0, 0, 0] },
    // no midnight: moves forward as native Date does
    { zone: 'America/Havana', value: '2024-03-10', expected: [2024, 3, 10, 1, 0, 0, 0] },
    // the zone skipped this whole day
    { zone: 'Pacific/Apia', value: '2011-12-30', expected: [2011, 12, 31, 0, 0, 0, 0] },
  ])('$zone: $value follows the rules of its own year', ({ zone, value, expected }) => {
    process.env['TZ'] = zone;
    expect(parts(coerceDate(value) ?? new Date(NaN))).toEqual(expected);
  });

  it('an instant on a day the local zone skipped is that instant', () => {
    process.env['TZ'] = 'Pacific/Apia';
    expect(coerceDate('2011-12-30T12:00:00Z')?.toISOString()).toBe('2011-12-30T12:00:00.000Z');
  });

  it('a valid Date is returned as a copy', () => {
    const date = new Date(2024, 0, 1);
    const result = coerceDate(date);
    expect(result).toEqual(date);
    expect(result).not.toBe(date);
  });

  it.each([
    { name: 'invalid Date', value: new Date('nope') },
    { name: 'text', value: 'tomorrow' },
    { name: 'US format', value: '06/20/2024' },
    { name: 'day that does not exist', value: '2024-02-30' },
    { name: 'date-time on 30 February', value: '2024-02-30T00:00:00Z' },
    { name: 'date-time on 31 April', value: '2024-04-31T10:00' },
    { name: 'date-time on 29 February of a common year', value: '2023-02-29T00:00Z' },
    { name: 'number', value: 1718870400000 },
    { name: 'null', value: null },
    { name: 'undefined', value: undefined },
    { name: 'empty', value: '' },
  ])('$name is null', ({ value }) => {
    expect(coerceDate(value)).toBeNull();
  });
});

describe('conversions', () => {
  it('toCalendarDate and toTime read local time', () => {
    process.env['TZ'] = 'Europe/Berlin';
    const date = new Date(2024, 11, 31, 23, 59, 58, 7);
    expect(toCalendarDate(date).toString()).toBe('2024-12-31');
    const time = toTime(date);
    expect([time.hour, time.minute, time.second, time.millisecond]).toEqual([23, 59, 58, 7]);
  });

  it('today is the local day', () => {
    const now = new Date();
    expect(today().toString()).toBe(toCalendarDate(now).toString());
  });

  it('toLocaleCalendar gives a Persian date for fa-IR and keeps Gregorian for en-US', () => {
    const day = createCalendarDate(2025, 3, 21);
    const persian = toLocaleCalendar(day, 'fa-IR');
    expect([persian.calendar.identifier, persian.year, persian.month, persian.day]).toEqual(['persian', 1404, 1, 1]);
    expect(toLocaleCalendar(day, 'en-US').calendar.identifier).toBe('gregory');
  });
});

describe('getMonthGrid', () => {
  it.each([
    // Gregorian, first day of the locale
    {
      name: 'en-US Feb 2026 starts on a Sunday and has four rows',
      month: [2026, 2, 1],
      locale: 'en-US',
      first: undefined,
      rows: 4,
      cell: '2026-02-01',
    },
    { name: 'en-US Jan 2026', month: [2026, 1, 1], locale: 'en-US', first: undefined, rows: 5, cell: '2025-12-28' },
    {
      name: 'en-US Aug 2026 needs six rows',
      month: [2026, 8, 1],
      locale: 'en-US',
      first: undefined,
      rows: 6,
      cell: '2026-07-26',
    },
    {
      name: 'de-DE starts on Monday',
      month: [2026, 1, 15],
      locale: 'de-DE',
      first: undefined,
      rows: 5,
      cell: '2025-12-29',
    },
    { name: 'Sunday given', month: [2026, 1, 1], locale: 'de-DE', first: 0, rows: 5, cell: '2025-12-28' },
    { name: 'Monday given', month: [2026, 1, 1], locale: 'en-US', first: 1, rows: 5, cell: '2025-12-29' },
    { name: 'Saturday given', month: [2026, 1, 1], locale: 'en-US', first: 6, rows: 6, cell: '2025-12-27' },
  ] as const)('$name', ({ month, locale, first, rows, cell }) => {
    const grid = getMonthGrid(day(month), locale, first);
    expect(grid).toHaveLength(rows);
    for (const week of grid) expect(week).toHaveLength(7);
    expect(grid[0]?.[0]?.toString()).toBe(cell);
  });

  it('fa-IR is Persian, starts on Saturday and holds the whole month', () => {
    const month = toLocaleCalendar(createCalendarDate(2025, 3, 25), 'fa-IR'); // Farvardin 1404
    const grid = getMonthGrid(month, 'fa-IR');
    expect(grid[0]?.[0]?.calendar.identifier).toBe('persian');
    expect(grid[0]?.[0]?.toString()).toBe(createCalendarDate(2025, 3, 15).toString()); // a Saturday
    const flat = grid.flat();
    expect(flat.filter((day) => day.month === 1)).toHaveLength(31);
    expect(grid.length).toBeGreaterThanOrEqual(5);
  });
});

describe('isWeekend and isOutOfBounds', () => {
  it('weekend by locale', () => {
    const saturday = createCalendarDate(2026, 1, 3);
    const friday = createCalendarDate(2026, 1, 2);
    expect(isWeekend(saturday, 'en-US')).toBe(true);
    expect(isWeekend(friday, 'en-US')).toBe(false);
    expect(isWeekend(friday, 'fa-IR')).toBe(true);
  });

  it.each([
    { name: 'inside', date: [2026, 1, 5], min: [2026, 1, 1], max: [2026, 1, 10], expected: false },
    { name: 'on the bounds', date: [2026, 1, 1], min: [2026, 1, 1], max: [2026, 1, 1], expected: false },
    { name: 'before min', date: [2025, 12, 31], min: [2026, 1, 1], max: [2026, 1, 10], expected: true },
    { name: 'after max', date: [2026, 1, 11], min: [2026, 1, 1], max: [2026, 1, 10], expected: true },
    { name: 'no bounds', date: [2026, 1, 11], min: undefined, max: undefined, expected: false },
  ] as const)('$name', ({ date, min, max, expected }) => {
    const make = (v: readonly number[] | undefined) => (v ? day(v) : null);
    expect(isOutOfBounds(day(date), make(min), make(max))).toBe(expected);
  });
});

describe('isSameDateValue', () => {
  const at = (hour: number) => new Date(2026, 11, 6, hour);
  const range = (start: number, end: number) => ({ start: at(start), end: at(end) });
  it.each([
    ['nothing and nothing', null, null, true],
    ['nothing and a date', null, at(9), false],
    ['a date and nothing', at(9), null, false],
    ['two dates of one time', at(9), at(9), true],
    ['two dates of two times', at(9), at(10), false],
    ['two ranges with the same ends', range(9, 17), range(9, 17), true],
    ['two ranges with another start', range(9, 17), range(8, 17), false],
    ['two ranges with another end', range(9, 17), range(9, 18), false],
    ['a range and nothing', range(9, 17), null, false],
    ['a date and a range that starts with it', at(9), range(9, 9), false],
    ['a range and a date', range(9, 9), at(9), false],
  ])('compares %s', (_, a, b, expected) => {
    expect(isSameDateValue(a, b)).toBe(expected);
  });
});

describe('formatter cache', () => {
  const constructions = () => vi.mocked(DateFormatter).mock.calls.length;
  const date = new Date(2026, 0, 5);

  it('constructs one formatter for the same locale and options', () => {
    const before = constructions();
    formatDate(date, 'en-GB', { month: 'long' });
    formatDate(date, 'en-GB', { month: 'long' });
    expect(constructions() - before).toBe(1);
  });

  it('drops the least recently used key when full and keeps one used just before', () => {
    const locale = (n: number) => `en-u-ca-x${String(n).padStart(3, '0')}`;
    for (let n = 0; n < CACHE_LIMIT; n += 1) formatDate(date, locale(n), { year: 'numeric' });
    formatDate(date, locale(0), { year: 'numeric' });
    formatDate(date, locale(CACHE_LIMIT), { year: 'numeric' });
    const before = constructions();
    formatDate(date, locale(0), { year: 'numeric' });
    expect(constructions() - before).toBe(0);
    formatDate(date, locale(1), { year: 'numeric' });
    expect(constructions() - before).toBe(1);
  });
});

describe('formatDate', () => {
  it('formats a Date, a CalendarDate and a Time', () => {
    process.env['TZ'] = 'Europe/Berlin';
    expect(formatDate(new Date(2026, 0, 5, 14, 5), 'en-US', { dateStyle: 'medium' })).toBe('Jan 5, 2026');
    expect(formatDate(createCalendarDate(2026, 1, 5), 'de-DE', { dateStyle: 'medium' })).toBe('05.01.2026');
    expect(formatDate(createTime(14, 5), 'en-US', { timeStyle: 'short' }).replace(/\s/g, ' ')).toBe('2:05 PM');
  });

  it('uses the Persian calendar for fa-IR', () => {
    const text = formatDate(createCalendarDate(2025, 3, 21), 'fa-IR', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    expect(text).toBe('۱۴۰۴/۱/۱');
  });

  it('formatDateToParts returns the parts', () => {
    const result = formatDateToParts(createCalendarDate(2026, 1, 5), 'en-US', { year: 'numeric', month: 'long' });
    expect(result.map((part) => [part.type, part.value])).toEqual([
      ['month', 'January'],
      ['literal', ' '],
      ['year', '2026'],
    ]);
  });
});

describe('import', () => {
  it('touches no global at import', async () => {
    await expect(import('../index')).resolves.toBeDefined();
  });
});
