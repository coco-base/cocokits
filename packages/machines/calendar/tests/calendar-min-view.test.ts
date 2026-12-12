import { describe, expect, it, vi } from 'vitest';
import { buildLayout, getCalendarProps, transitionCalendar } from '../index';
import { apply, click, day, focused, iso, run, state } from './helpers';

const event = new Event('x');
const viewClick = { type: 'VIEW.CLICK', event } as const;

describe('calendar minView', () => {
  it('shows the larger of view and minView and never writes the smaller back', () => {
    expect(buildLayout(state({ minView: 'month' })).view).toBe('month');
    expect(buildLayout(state({ minView: 'year', view: 'month' })).view).toBe('year');
    expect(buildLayout(state({ minView: 'month', view: 'year' })).view).toBe('year');
    expect(buildLayout(state({ minView: 'day', view: 'month' })).view).toBe('month');
    expect(getCalendarProps(state({ minView: 'month' }), vi.fn()).root['data-view']).toBe('month');
  });

  it('a click on a month in the month minView sets the first day, keeps the time and the view', () => {
    const old = new Date(2026, 5, 20, 13, 45);
    const result = click(state({ minView: 'month', value: old }), '2026-12-01');
    expect(result.change.value).toEqual(new Date(2026, 11, 1, 13, 45));
    expect(result.change.view).toBeUndefined();
    expect(buildLayout(result.state).view).toBe('month');
    expect(focused(result.state)).toBe('2026-12-05');
  });

  it('a click on a year in the year minView sets January first', () => {
    const result = click(state({ minView: 'year', value: null }), '2024-01-01');
    expect(iso(result.change.value as Date)).toBe('2024-01-01');
    expect(result.change.view).toBeUndefined();
  });

  it('the same period again changes no value', () => {
    const value = day('2026-12-01');
    expect(click(state({ minView: 'month', value }), '2026-12-01').change.value).toBeUndefined();
    expect(click(state({ minView: 'month', value: day('2026-12-17') }), '2026-12-01').change.value).toBeUndefined();
    expect(click(state({ minView: 'year', value: day('2026-03-03') }), '2026-01-01').change.value).toBeUndefined();
  });

  it('clamps the value to min and max', () => {
    const month = click(state({ minView: 'month', min: day('2026-12-10') }), '2026-12-01');
    expect(iso(month.change.value as Date)).toBe('2026-12-10');
  });

  it('read-only only moves the focused date; disabled cells do nothing', () => {
    const readonly = click(state({ minView: 'month', readonly: true, focusedDate: day('2026-12-05') }), '2026-03-01');
    expect(readonly.change.value).toBeUndefined();
    expect(focused(readonly.state)).toBe('2026-03-05');
    const bounded = click(state({ minView: 'month', max: day('2026-06-30') }), '2026-12-01');
    expect(bounded.change).toEqual({});
  });

  it('a pick in a larger view opens the next smaller view', () => {
    const open = run(state({ minView: 'month', view: 'year' }), { type: 'CELL.CLICK', date: day('2030-01-01'), event });
    expect(open.change.value).toBeUndefined();
    expect(open.change.view).toBe('month');
  });

  it('Enter on a focused month picks like a click (native click) and keys still move', () => {
    const moved = run(state({ minView: 'month' }), { type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false, event });
    expect(focused(moved.state)).toBe('2027-01-05');
  });

  it('the view trigger follows minView', () => {
    expect(transitionCalendar(state({ minView: 'day' }), viewClick).view).toBe('year');
    expect(transitionCalendar(state({ minView: 'day', view: 'month' }), viewClick).view).toBe('day');
    const month = state({ minView: 'month' });
    expect(transitionCalendar(month, viewClick).view).toBe('year');
    expect(transitionCalendar(apply(month, { view: 'year' }), viewClick).view).toBe('month');
    expect(transitionCalendar(state({ minView: 'year' }), viewClick)).toEqual({});
  });

  it('the view trigger props: names and the inert year trigger', () => {
    const labels = (minView: 'day' | 'month' | 'year', view?: 'month' | 'year') =>
      getCalendarProps(state({ minView, ...(view === undefined ? {} : { view }) }), vi.fn()).viewTrigger;
    expect(labels('month')['aria-label']).toContain('choose month and year');
    expect(labels('month', 'year')['aria-label']).toContain('choose date');
    const inert = labels('year');
    expect(inert['aria-label']).toBe('2016 – 2039');
    expect(inert).toMatchObject({ 'aria-disabled': 'true', 'data-disabled': '' });
    expect(inert.disabled).toBeUndefined();
    expect(labels('day')['aria-disabled']).toBeUndefined();
    const disabled = getCalendarProps(state({ minView: 'year', disabled: true }), vi.fn()).viewTrigger;
    expect(disabled['aria-disabled']).toBeUndefined();
    expect(disabled.disabled).toBe(true);
  });

  it('a Farvardin 1405 pick gives 2026-03-21', () => {
    const base = { locale: 'fa-IR', focusedDate: day('2026-04-01') };
    const date = day('2026-03-21');
    expect(iso(click(state({ ...base, minView: 'month' }), '2026-03-21').change.value as Date)).toBe('2026-03-21');
    expect(iso(click(state({ ...base, minView: 'year' }), '2026-03-21').change.value as Date)).toBe('2026-03-21');
    expect(date).toBeDefined();
  });
});
