import { describe, expect, it, vi } from 'vitest';
import {
  buildLayout,
  getCalendarProps,
  resolveVisibleStart,
  transitionCalendar,
  type CalendarDay,
  type CalendarState,
} from '../index';
import { apply, cellAt, click, day, focused, iso, run, state, triggerAt, def } from './helpers';

const event = new Event('x');
const preview = (current: CalendarState, at: string) => run(current, { type: 'CELL.PREVIEW', date: day(at) }).state;

describe('single selection', () => {
  it('sets the value and reports it once, keeping the time of the old value', () => {
    const current = state({ value: new Date(2026, 11, 1, 14, 30, 15) });
    const { change } = click(current, '2026-12-10');
    const value = change.value as Date;
    expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2026, 11, 10]);
    expect([value.getHours(), value.getMinutes(), value.getSeconds()]).toEqual([14, 30, 15]);
    expect(iso(def(change.focusedDate))).toBe('2026-12-10');
  });

  it('uses midnight when there is no old value', () => {
    const value = click(state(), '2026-12-10').change.value as Date;
    expect([value.getHours(), value.getMinutes()]).toEqual([0, 0]);
  });

  it('reports nothing for the selected day again', () => {
    const current = state({ value: new Date(2026, 11, 10, 9, 0), focusedDate: day('2026-12-10') });
    expect(click(current, '2026-12-10').change).toEqual({});
  });

  it('does nothing on a disabled day, a disabled calendar and an outside day; moves focus only when read-only', () => {
    expect(click(state({ min: day('2026-12-08') }), '2026-12-03').change).toEqual({});
    expect(click(state({ disabled: true }), '2026-12-10').change).toEqual({});
    expect(click(state(), '2026-11-29').change).toEqual({});
    const readonly = click(state({ readonly: true }), '2026-12-10').change;
    expect(readonly.value).toBeUndefined();
    expect(iso(def(readonly.focusedDate))).toBe('2026-12-10');
  });
});

describe('blocking and day config', () => {
  const dayConfig = vi.fn((info: CalendarDay) =>
    info.iso === '2026-12-25' ? { unavailable: true, tone: 'holiday', description: 'Christmas Day' } : undefined,
  );

  it('marks a day blocked by the function', () => {
    const current = state({ isDateUnavailable: (date) => date.getDay() === 0 });
    const cell = cellAt(current, '2026-12-06');
    expect(cell.unavailable).toBe(true);
    expect(cell.disabled).toBe(false);
    expect(triggerAt(current, '2026-12-06')).toMatchObject({ 'data-unavailable': '', 'aria-disabled': 'true' });
    expect(triggerAt(current, '2026-12-07')['data-unavailable']).toBeUndefined();
  });

  it('marks a day blocked by the day config, with its tone and description', () => {
    const current = state({ dayConfig });
    expect(cellAt(current, '2026-12-25')).toMatchObject({
      unavailable: true,
      tone: 'holiday',
      description: 'Christmas Day',
    });
    const trigger = triggerAt(current, '2026-12-25');
    expect(trigger).toMatchObject({ 'data-unavailable': '', 'aria-disabled': 'true' });
    expect(Object.keys(trigger).filter((name) => name.includes('tone'))).toEqual([]);
  });

  it('links the hidden description to the cell', () => {
    const current = state({ dayConfig });
    const parts = getCalendarProps(current, vi.fn());
    const cell = cellAt(current, '2026-12-25');
    const description = parts.cellDescription(cell);
    expect(description).toMatchObject({ text: 'Christmas Day', hidden: true });
    expect(parts.cellTrigger(cell)['aria-describedby']).toBe(description?.id);
    expect(parts.cellDescription(cellAt(current, '2026-12-24'))).toBeUndefined();
    expect(parts.cellTrigger(cellAt(current, '2026-12-24'))['aria-describedby']).toBeUndefined();
  });

  it('works with each source alone and with both', () => {
    const both = state({ dayConfig, isDateUnavailable: (date) => date.getDate() === 24 });
    expect(cellAt(both, '2026-12-24').unavailable).toBe(true);
    expect(cellAt(both, '2026-12-25').unavailable).toBe(true);
    expect(cellAt(both, '2026-12-23').unavailable).toBe(false);
  });

  it('gives the day config the date, the iso text, the weekday and the weekend fact', () => {
    const seen = vi.fn(() => undefined);
    buildLayout(state({ dayConfig: seen }));
    expect(seen).toHaveBeenCalledWith({ date: day('2026-12-05'), iso: '2026-12-05', weekday: 6, weekend: true });
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ iso: '2026-12-07', weekday: 1, weekend: false }));
  });

  it('keeps an unavailable day focusable and cannot select it', () => {
    const current = state({ dayConfig });
    const result = click(current, '2026-12-25');
    expect(result.change.value).toBeUndefined();
    expect(iso(def(result.change.focusedDate))).toBe('2026-12-25');
    expect(triggerAt(current, '2026-12-25')['data-disabled']).toBeUndefined();
  });
});

describe('range selection', () => {
  const range = (over: Partial<CalendarState> = {}) => state({ selection: 'range', ...over });
  const pickRange = (current: CalendarState, first: string, second: string) =>
    click(click(current, first).state, second);

  it('keeps the value at the first pick and shows the range from the anchor to the preview', () => {
    const first = click(range(), '2026-12-10');
    expect(first.change.value).toBeUndefined();
    expect(first.state.anchor).toEqual(day('2026-12-10'));
    const hovered = preview(first.state, '2026-12-14');
    expect(cellAt(hovered, '2026-12-10')).toMatchObject({ selected: true, rangeStart: true, rangeEnd: false });
    expect(cellAt(hovered, '2026-12-12')).toMatchObject({ selected: true, rangeStart: false, rangeEnd: false });
    expect(cellAt(hovered, '2026-12-14')).toMatchObject({ selected: true, rangeEnd: true });
    expect(cellAt(hovered, '2026-12-15').selected).toBe(false);
    expect(triggerAt(hovered, '2026-12-14')).toMatchObject({ 'data-selected': '', 'data-range-end': '' });
    expect(triggerAt(hovered, '2026-12-10')['data-range-start']).toBe('');
  });

  it('shows the preview before the anchor in order', () => {
    const hovered = preview(click(range(), '2026-12-10').state, '2026-12-07');
    expect(cellAt(hovered, '2026-12-07').rangeStart).toBe(true);
    expect(cellAt(hovered, '2026-12-10').rangeEnd).toBe(true);
  });

  it('follows the focus with the preview when keys move while an anchor is set', () => {
    const anchored = click(range(), '2026-12-10').state;
    const moved = run(anchored, { type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false, event }).state;
    expect(iso(def(moved.preview))).toBe('2026-12-11');
  });

  it('sets the ordered value at the second pick and reports it once', () => {
    const forward = pickRange(range(), '2026-12-10', '2026-12-14');
    expect(forward.change.value).toEqual({ start: day('2026-12-10'), end: day('2026-12-14') });
    expect(forward.state.anchor).toBeNull();
    const backward = pickRange(range(), '2026-12-14', '2026-12-10');
    expect(backward.change.value).toEqual({ start: day('2026-12-10'), end: day('2026-12-14') });
  });

  it('gives a one-day range when the anchor day is picked again', () => {
    expect(pickRange(range(), '2026-12-10', '2026-12-10').change.value).toEqual({
      start: day('2026-12-10'),
      end: day('2026-12-10'),
    });
  });

  it('keeps the time of each old end', () => {
    const old = { start: new Date(2026, 11, 1, 8, 15), end: new Date(2026, 11, 2, 17, 45) };
    const done = pickRange(range({ value: old }), '2026-12-10', '2026-12-14').change.value as {
      start: Date;
      end: Date;
    };
    expect([done.start.getHours(), done.start.getMinutes()]).toEqual([8, 15]);
    expect([done.end.getHours(), done.end.getMinutes()]).toEqual([17, 45]);
  });

  it('drops the anchor on Escape and shows the value again', () => {
    const value = { start: day('2026-12-01'), end: day('2026-12-03') };
    const anchored = preview(click(range({ value }), '2026-12-10').state, '2026-12-14');
    expect(cellAt(anchored, '2026-12-12').selected).toBe(true);
    expect(cellAt(anchored, '2026-12-02').selected).toBe(false);
    const dropped = run(anchored, { type: 'ROOT.ESCAPE', event });
    expect(dropped.state.anchor).toBeNull();
    expect(cellAt(dropped.state, '2026-12-02').selected).toBe(true);
    expect(cellAt(dropped.state, '2026-12-12').selected).toBe(false);
    expect(transitionCalendar(range(), { type: 'ROOT.ESCAPE', event })).toEqual({});
  });

  describe('a blocked day', () => {
    const blocked = (over: Partial<CalendarState> = {}) =>
      range({ isDateUnavailable: (date) => iso(date) === '2026-12-12', ...over });
    const table = [
      {
        name: 'before the blocked day',
        anchor: '2026-12-10',
        target: '2026-12-11',
        allowNonContiguousRanges: false,
        disabled: false,
        picked: true,
      },
      {
        name: 'the blocked day itself',
        anchor: '2026-12-10',
        target: '2026-12-12',
        allowNonContiguousRanges: false,
        disabled: false,
        picked: false,
      },
      {
        name: 'beyond the blocked day',
        anchor: '2026-12-10',
        target: '2026-12-14',
        allowNonContiguousRanges: false,
        disabled: true,
        picked: false,
      },
      {
        name: 'beyond it, flag on',
        anchor: '2026-12-10',
        target: '2026-12-14',
        allowNonContiguousRanges: true,
        disabled: false,
        picked: true,
      },
      {
        name: 'backwards, beyond',
        anchor: '2026-12-15',
        target: '2026-12-11',
        allowNonContiguousRanges: false,
        disabled: true,
        picked: false,
      },
      {
        name: 'backwards, before it',
        anchor: '2026-12-15',
        target: '2026-12-13',
        allowNonContiguousRanges: false,
        disabled: false,
        picked: true,
      },
    ];

    it.each(table)('$name', ({ anchor, target, allowNonContiguousRanges, disabled, picked }) => {
      const current = blocked({ allowNonContiguousRanges });
      const anchored = click(current, anchor).state;
      expect(triggerAt(anchored, target)['data-disabled'] !== undefined).toBe(disabled);
      const result = click(anchored, target);
      expect(result.change.value !== undefined).toBe(picked);
      if (picked) {
        expect(result.change.value).toEqual({
          start: day(def([anchor, target].sort()[0])),
          end: day(def([anchor, target].sort()[1])),
        });
      }
    });

    it('lets the arrow keys land on a day the range rule disables, and on the blocked day', () => {
      const anchored = click(blocked(), '2026-12-10').state;
      let current = apply(anchored, { focusedDate: day('2026-12-11') });
      current = run(current, { type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false, event }).state;
      expect(focused(current)).toBe('2026-12-12');
      current = run(current, { type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false, event }).state;
      expect(focused(current)).toBe('2026-12-13');
      expect(triggerAt(current, '2026-12-13')['data-disabled']).toBe('');
    });

    it('stops at max while an anchor is set', () => {
      const anchored = click(range({ max: day('2026-12-20') }), '2026-12-10').state;
      const atMax = apply(anchored, { focusedDate: day('2026-12-20') });
      expect(run(atMax, { type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false, event }).change).toEqual({});
    });

    it('draws no range limit before an anchor is set', () => {
      expect(triggerAt(blocked(), '2026-12-14')['data-disabled']).toBeUndefined();
    });
  });
});

describe('views', () => {
  it('opens the year view from the day view, and returns from the month and year views', () => {
    const toYear = run(state(), { type: 'VIEW.CLICK', event });
    expect(toYear.state.view).toBe('year');
    expect(toYear.change.view).toBe('year');
    expect(run(toYear.state, { type: 'VIEW.CLICK', event }).state.view).toBe('day');
    expect(run(state({ view: 'month' }), { type: 'VIEW.CLICK', event }).state.view).toBe('day');
  });

  it('opens the month view of a picked year, then the day view of a picked month', () => {
    const year = click(state({ view: 'year' }), '2030-01-01');
    expect(year.state.view).toBe('month');
    expect(focused(year.state)).toBe('2030-12-05');
    const month = click(year.state, '2030-02-01');
    expect(month.state.view).toBe('day');
    expect(focused(month.state)).toBe('2030-02-05');
    expect(buildLayout(month.state).heading).toBe('February 2030');
  });

  it('clamps the day to the picked month and the date to min and max', () => {
    expect(focused(click(state({ view: 'month', focusedDate: day('2026-01-31') }), '2026-02-01').state)).toBe(
      '2026-02-28',
    );
    const bounded = click(state({ view: 'year', max: day('2030-06-10') }), '2030-01-01');
    expect(focused(bounded.state)).toBe('2030-06-10');
  });

  it('does not open a month or year that is outside min and max', () => {
    expect(click(state({ view: 'month', max: day('2026-06-01') }), '2026-09-01').change).toEqual({});
  });
});

describe('paging', () => {
  const next = (current: CalendarState) => run(current, { type: 'NEXT.CLICK', event });
  const prev = (current: CalendarState) => run(current, { type: 'PREV.CLICK', event });

  it('moves one month and the focused date by the same amount', () => {
    const result = next(state());
    expect(iso(resolveVisibleStart(result.state))).toBe('2027-01-01');
    expect(focused(result.state)).toBe('2027-01-05');
    expect(focused(prev(state()).state)).toBe('2026-11-05');
    expect(focused(next(state({ focusedDate: day('2026-01-31') })).state)).toBe('2026-02-28');
  });

  it('moves by one month or by the number of months with pagedNavigation', () => {
    const base = { numberOfMonths: 2, visibleStart: day('2026-12-01') };
    expect(iso(resolveVisibleStart(next(state(base)).state))).toBe('2027-01-01');
    expect(iso(resolveVisibleStart(next(state({ ...base, pagedNavigation: true })).state))).toBe('2027-02-01');
    expect(focused(next(state({ ...base, pagedNavigation: true })).state)).toBe('2027-02-05');
    expect(iso(resolveVisibleStart(prev(state({ ...base, pagedNavigation: true })).state))).toBe('2026-10-01');
  });

  it('moves a year in the month view and 24 years in the year view', () => {
    expect(focused(next(state({ view: 'month' })).state)).toBe('2027-12-05');
    expect(focused(prev(state({ view: 'month' })).state)).toBe('2025-12-05');
    expect(focused(next(state({ view: 'year' })).state)).toBe('2050-12-05');
    expect(focused(prev(state({ view: 'year' })).state)).toBe('2002-12-05');
  });

  it('disables the buttons beyond min and max and does nothing then', () => {
    const bounds = { min: day('2026-12-01'), max: day('2026-12-31') };
    const parts = getCalendarProps(state(bounds), vi.fn());
    expect(parts.prevTrigger).toMatchObject({ 'aria-disabled': 'true', 'data-disabled': '' });
    expect(parts.nextTrigger).toMatchObject({ 'aria-disabled': 'true', 'data-disabled': '' });
    expect(parts.prevTrigger.disabled).toBeUndefined();
    expect(prev(state(bounds)).change).toEqual({});
    expect(next(state(bounds)).change).toEqual({});
    const open = getCalendarProps(state({ min: day('2026-11-15') }), vi.fn());
    expect(open.prevTrigger['aria-disabled']).toBeUndefined();
    expect(open.nextTrigger['data-disabled']).toBeUndefined();
  });

  it('disables the page buttons by min and max in the month and year views', () => {
    expect(
      getCalendarProps(state({ view: 'month', min: day('2026-01-01') }), vi.fn()).prevTrigger['aria-disabled'],
    ).toBe('true');
    expect(
      getCalendarProps(state({ view: 'year', max: day('2039-12-31') }), vi.fn()).nextTrigger['aria-disabled'],
    ).toBe('true');
    expect(
      getCalendarProps(state({ view: 'year', max: day('2040-01-01') }), vi.fn()).nextTrigger['aria-disabled'],
    ).toBeUndefined();
  });

  it('marks the heading of several months and pages for a focused date that leaves them', () => {
    const two = state({ numberOfMonths: 2, visibleStart: day('2026-12-01'), focusedDate: day('2027-01-20') });
    expect(buildLayout(two).heading).toBe('December 2026 – January 2027');
    const away = state({ numberOfMonths: 2, visibleStart: day('2026-12-01'), focusedDate: day('2027-05-20') });
    expect(buildLayout(away).heading).toBe('April 2027 – May 2027');
    expect(buildLayout(away).grids).toHaveLength(2);
  });

  it('never draws a focusable outside day, and a day only once as a tab stop with several months', () => {
    const parts = getCalendarProps(state({ numberOfMonths: 2 }), vi.fn());
    const stops = parts.layout.grids
      .flatMap((grid) => grid.weeks.flat())
      .filter((cell) => parts.cellTrigger(cell).tabIndex === 0);
    expect(stops).toHaveLength(1);
  });
});

describe('disabled and read-only', () => {
  it('disables the header buttons natively and the cells by aria-disabled', () => {
    const current = state({ disabled: true, value: day('2026-12-05') });
    const parts = getCalendarProps(current, vi.fn());
    expect(parts.prevTrigger).toMatchObject({ disabled: true, 'data-disabled': '' });
    expect(parts.viewTrigger).toMatchObject({ disabled: true, 'data-disabled': '' });
    const trigger = triggerAt(current, '2026-12-05');
    expect(trigger).toMatchObject({ tabIndex: -1, 'aria-disabled': 'true', 'data-disabled': '' });
    expect(trigger).not.toHaveProperty('disabled');
    expect(run(current, { type: 'NEXT.CLICK', event }).change).toEqual({});
    expect(run(current, { type: 'VIEW.CLICK', event }).change).toEqual({});
  });

  it('lets a read-only calendar move around and page, but not select', () => {
    const current = state({ readonly: true });
    expect(triggerAt(current, '2026-12-05').tabIndex).toBe(0);
    expect(run(current, { type: 'NEXT.CLICK', event }).change.focusedDate).toBeDefined();
    expect(run(current, { type: 'VIEW.CLICK', event }).change.view).toBe('year');
    expect(click(current, '2026-12-10').change.value).toBeUndefined();
    const range = state({ selection: 'range', readonly: true });
    expect(click(range, '2026-12-10').change.anchor).toBeUndefined();
  });
});

describe('the Persian calendar', () => {
  const fa = (over: Partial<CalendarState> = {}) => state({ locale: 'fa-IR', ...over });

  it('shows the year page 1392 to 1415', () => {
    const layout = buildLayout(fa({ view: 'year' }));
    const cells = def(layout.grids[0]).weeks.flat();
    expect(cells).toHaveLength(24);
    expect(def(cells[0]).text).toBe('۱۳۹۲');
    expect(def(cells[23]).text).toBe('۱۴۱۵');
    expect(layout.heading).toBe('۱۳۹۲ – ۱۴۱۵');
  });

  it('shows the month view of 1405 from Farvardin to Esfand', () => {
    const layout = buildLayout(fa({ view: 'month' }));
    const cells = def(layout.grids[0]).weeks.flat();
    expect(cells).toHaveLength(12);
    const parts = getCalendarProps(fa({ view: 'month' }), vi.fn());
    expect(parts.cellTrigger(def(cells[0]))['data-value']).toBe('2026-03-21');
    expect(parts.cellTrigger(def(cells[11]))['data-value']).toBe('2027-02-20');
    const years = getCalendarProps(fa({ view: 'year' }), vi.fn());
    const year1405 = def(
      def(years.layout.grids[0])
        .weeks.flat()
        .find((cell) => cell.text === '۱۴۰۵'),
    );
    expect(years.cellTrigger(year1405)['data-value']).toBe('2026-03-21');
    expect(layout.heading).toBe('۱۴۰۵');
  });

  it('focuses the Gregorian day of a picked Persian year and month', () => {
    const year = click(fa({ view: 'year' }), '2021-03-21');
    expect(year.state.view).toBe('month');
    expect(buildLayout({ ...year.state, view: 'day' }).heading).toContain('۱۴۰۰');
    expect(focused(year.state).startsWith('2021-12-')).toBe(true);
    expect(buildLayout({ ...year.state, view: 'day' }).heading).toContain('آذر');
    const month = click(fa({ view: 'month' }), '2026-03-21');
    expect(focused(month.state)).toBe('2026-04-03');
  });

  it('goes from Esfand to Farvardin with next', () => {
    const current = fa({ focusedDate: day('2027-03-10') });
    expect(buildLayout(current).heading).toContain('اسفند');
    const result = run(current, { type: 'NEXT.CLICK', event });
    expect(focused(result.state)).toBe('2027-04-08');
    expect(buildLayout(result.state).heading).toContain('فروردین');
    expect(buildLayout(result.state).heading).toContain('۱۴۰۶');
  });

  it('draws the value as a Gregorian data-value', () => {
    const current = fa({ value: day('2026-12-05') });
    expect(triggerAt(current, '2026-12-05')).toMatchObject({ 'data-value': '2026-12-05', 'data-selected': '' });
  });
});
