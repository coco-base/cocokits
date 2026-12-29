import { describe, expect, it } from 'vitest';
import { isPickedAgain, transitionCalendar, type CalendarState } from '../index';
import { day, state } from './helpers';

const event = new Event('x');
const isAgain = (over: Partial<CalendarState>, date: string): boolean => {
  const current = state({ value: new Date(2026, 11, 10, 9, 30), ...over });
  const click = { type: 'CELL.CLICK', date: day(date), event } as const;
  const isPicked = isPickedAgain(current, click);
  // A pick is either a new value or the held one, never both.
  if (isPicked) expect(transitionCalendar(current, click).value).toBeUndefined();
  return isPicked;
};

describe('isPickedAgain', () => {
  it('is true for the held day, month and year in the smallest view', () => {
    expect(isAgain({}, '2026-12-10')).toBe(true);
    expect(isAgain({ minView: 'month' }, '2026-12-01')).toBe(true);
    expect(isAgain({ minView: 'year' }, '2026-01-01')).toBe(true);
  });

  it('is false for another day and with no value', () => {
    expect(isAgain({}, '2026-12-11')).toBe(false);
    expect(isAgain({ value: null }, '2026-12-10')).toBe(false);
  });

  it('is false for a month or a year that opens the next view', () => {
    expect(isAgain({ view: 'month' }, '2026-12-01')).toBe(false);
    expect(isAgain({ view: 'year', minView: 'month' }, '2026-01-01')).toBe(false);
  });

  it('is false where the user cannot pick', () => {
    expect(isAgain({ disabled: true }, '2026-12-10')).toBe(false);
    expect(isAgain({ readonly: true }, '2026-12-10')).toBe(false);
    expect(isAgain({ min: day('2026-12-12') }, '2026-12-10')).toBe(false);
    expect(isAgain({ isDateUnavailable: () => true }, '2026-12-10')).toBe(false);
  });

  it('is false for a range and for every other event', () => {
    const value = { start: day('2026-12-10'), end: day('2026-12-10') };
    expect(isAgain({ selection: 'range', value }, '2026-12-10')).toBe(false);
    const current = state({ value: day('2026-12-10') });
    expect(isPickedAgain(current, { type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false, event })).toBe(false);
  });
});
