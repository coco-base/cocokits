import { describe, expect, it, vi } from 'vitest';
import {
  CALENDAR_LABELS,
  buildLayout,
  calendarAnatomy,
  calendarMeta,
  getCalendarProps,
  getInitialFocusedDate,
  type CalendarCellState,
  type CalendarState,
} from '../index';
import { cellAt, cells, day, iso, state, triggerAt, def } from './helpers';

const parts = (over: Partial<CalendarState> = {}) => getCalendarProps(state(over), vi.fn());

describe('anatomy and classes', () => {
  it('names the sixteen parts and their classes', () => {
    expect(Object.keys(calendarAnatomy.parts)).toHaveLength(16);
    expect(calendarAnatomy.classes).toMatchObject({
      root: 'cck-calendar',
      header: 'cck-calendar__header',
      prevTrigger: 'cck-calendar__prev-trigger',
      nextTrigger: 'cck-calendar__next-trigger',
      viewTrigger: 'cck-calendar__view-trigger',
      viewTriggerIcon: 'cck-calendar__view-trigger-icon',
      heading: 'cck-calendar__heading',
      announcement: 'cck-calendar__announcement',
      grid: 'cck-calendar__grid',
      gridHead: 'cck-calendar__grid-head',
      gridBody: 'cck-calendar__grid-body',
      gridRow: 'cck-calendar__grid-row',
      headCell: 'cck-calendar__head-cell',
      cell: 'cck-calendar__cell',
      cellTrigger: 'cck-calendar__cell-trigger',
      cellDescription: 'cck-calendar__cell-description',
    });
  });

  it('puts every class on its part', () => {
    const p = parts();
    const cell = cellAt(state(), '2026-12-05');
    expect(p.root.class).toBe('cck-calendar');
    expect(p.header.class).toBe('cck-calendar__header');
    expect(p.prevTrigger.class).toBe('cck-calendar__prev-trigger');
    expect(p.nextTrigger.class).toBe('cck-calendar__next-trigger');
    expect(p.viewTrigger.class).toBe('cck-calendar__view-trigger');
    expect(p.viewTriggerIcon.class).toBe('cck-calendar__view-trigger-icon');
    expect(p.heading.class).toBe('cck-calendar__heading');
    expect(p.announcement.class).toBe('cck-calendar__announcement');
    expect(p.grid(def(p.layout.grids[0])).class).toBe('cck-calendar__grid');
    expect(p.gridHead.class).toBe('cck-calendar__grid-head');
    expect(p.gridBody.class).toBe('cck-calendar__grid-body');
    expect(p.gridRow.class).toBe('cck-calendar__grid-row');
    expect(p.headCell(def(p.layout.weekdays[0])).class).toBe('cck-calendar__head-cell');
    expect(p.cell(cell).class).toBe('cck-calendar__cell');
    expect(p.cellTrigger(cell).class).toBe('cck-calendar__cell-trigger');
  });
});

describe('the day view of December 2026 in en-US', () => {
  const layout = buildLayout(state());

  it('draws five weeks that start on Sunday 29 November', () => {
    expect(layout.view).toBe('day');
    expect(layout.heading).toBe('December 2026');
    expect(layout.grids).toHaveLength(1);
    const weeks = def(layout.grids[0]).weeks;
    expect(weeks).toHaveLength(5);
    expect(iso(def(def(weeks[0])[0]).date)).toBe('2026-11-29');
    expect(iso(def(def(weeks[4])[6]).date)).toBe('2027-01-02');
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });

  it('draws six weeks with fixedWeeks', () => {
    expect(def(buildLayout(state({ fixedWeeks: true })).grids[0]).weeks).toHaveLength(6);
    expect(def(buildLayout(state({ focusedDate: day('2026-02-10'), fixedWeeks: true })).grids[0]).weeks).toHaveLength(
      6,
    );
  });

  it('reads the text, the full name and the facts of a day', () => {
    const cell = cellAt(state(), '2026-12-05');
    expect(cell).toMatchObject({
      view: 'day',
      text: '5',
      label: 'Saturday, December 5, 2026',
      weekend: true,
      outsideMonth: false,
      unavailable: false,
      disabled: false,
      selected: false,
      today: false,
    });
    const outside = def(cells(state()).find((c) => iso(c.date) === '2026-11-29'));
    expect(outside).toMatchObject({ outsideMonth: true, disabled: true });
  });

  it('marks today only when the adapter passes it', () => {
    expect(cellAt(state(), '2026-12-06').today).toBe(true);
    expect(cellAt(state({ today: undefined }), '2026-12-06').today).toBe(false);
    const props = triggerAt(state(), '2026-12-06');
    expect(props).toMatchObject({ 'aria-current': 'date', 'data-today': '' });
    const before = triggerAt(state({ today: undefined }), '2026-12-06');
    expect(before['aria-current']).toBeUndefined();
    expect(before['data-today']).toBeUndefined();
  });

  it('gives the single tab stop to the focused date and none to outside days', () => {
    const stops = cells(state()).filter((cell) => getCalendarProps(state(), vi.fn()).cellTrigger(cell).tabIndex === 0);
    expect(stops.map((cell) => iso(cell.date))).toEqual(['2026-12-05']);
    const none = cells(state({ disabled: true })).filter(
      (cell) => getCalendarProps(state({ disabled: true }), vi.fn()).cellTrigger(cell).tabIndex === 0,
    );
    expect(none).toEqual([]);
  });
});

describe('props per part', () => {
  it('gives the root the group role and the facts', () => {
    expect(parts().root).toMatchObject({ role: 'group', 'data-view': 'day' });
    expect(parts().root['data-disabled']).toBeUndefined();
    expect(parts({ disabled: true }).root['data-disabled']).toBe('');
    expect(parts({ readonly: true }).root['data-readonly']).toBe('');
    expect(parts({ view: 'year' }).root['data-view']).toBe('year');
    expect(parts().root['data-view']).toBe(calendarMeta.dataAttrDetails?.['data-view']?.default);
  });

  it('names the grid by the heading, or by its month when several are shown', () => {
    const one = parts();
    expect(one.grid(def(one.layout.grids[0]))).toMatchObject({
      role: 'grid',
      'aria-labelledby': one.heading.id,
      'data-view': 'day',
    });
    expect(one.grid(def(one.layout.grids[0]))['aria-label']).toBeUndefined();
    const two = parts({ numberOfMonths: 2 });
    expect(two.layout.grids).toHaveLength(2);
    expect(two.grid(def(two.layout.grids[1]))['aria-label']).toBe('January 2027');
    expect(two.grid(def(two.layout.grids[1]))['aria-labelledby']).toBeUndefined();
    expect(two.layout.heading).toBe('December 2026 – January 2027');
  });

  it('marks a range calendar multiselectable, and a disabled or read-only one on its grids', () => {
    const grid = (over: Partial<CalendarState>) => {
      const p = parts(over);
      return p.grid(def(p.layout.grids[0]));
    };
    expect(grid({})['aria-multiselectable']).toBeUndefined();
    expect(grid({ selection: 'range' })['aria-multiselectable']).toBe('true');
    expect(grid({ readonly: true })['aria-readonly']).toBe('true');
    expect(grid({ disabled: true })['aria-disabled']).toBe('true');
    expect(grid({})['aria-disabled']).toBeUndefined();
  });

  it('gives a head cell its column scope, the long name and the weekend fact', () => {
    const p = parts();
    expect(p.layout.weekdays.map((w) => w.text)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    expect(p.headCell(def(p.layout.weekdays[6]))).toMatchObject({ scope: 'col', abbr: 'Saturday', 'data-weekend': '' });
    expect(p.headCell(def(p.layout.weekdays[1]))['data-weekend']).toBeUndefined();
  });

  it('gives a cell trigger its facts', () => {
    const trigger = triggerAt(state({ value: day('2026-12-05'), min: day('2026-12-02') }), '2026-12-05');
    expect(trigger).toMatchObject({
      type: 'button',
      'aria-label': 'Saturday, December 5, 2026',
      'data-value': '2026-12-05',
      'data-selected': '',
      'data-weekend': '',
    });
    const disabled = triggerAt(state({ min: day('2026-12-02') }), '2026-12-01');
    expect(disabled).toMatchObject({ 'aria-disabled': 'true', 'data-disabled': '' });
    expect(disabled).not.toHaveProperty('disabled');
  });

  it('renders the announcement with the heading text, hidden from sight', () => {
    for (const over of [{}, { view: 'month' as const }, { view: 'year' as const }, { numberOfMonths: 2 }]) {
      const p = parts(over);
      expect(p.announcement.text).toBe(p.layout.heading);
      expect(p.announcement).toMatchObject({ 'aria-live': 'polite', 'aria-atomic': 'true' });
      expect(p.announcement.style).toContain('clip-path:inset(50%)');
    }
  });

  it('emits only data attributes that the meta declares', () => {
    const cases: Partial<CalendarState>[] = [
      {},
      { selection: 'range', value: { start: day('2026-12-02'), end: day('2026-12-04') }, numberOfMonths: 2 },
      { view: 'month', value: day('2026-12-05') },
      { view: 'year' },
      { disabled: true, readonly: true, isDateUnavailable: () => true },
      { selection: 'range', anchor: day('2026-12-02'), preview: day('2026-12-07') },
    ];
    for (const over of cases) {
      const p = parts(over);
      const declared = (name: keyof typeof calendarMeta.dataAttrs) => calendarMeta.dataAttrs[name];
      const check = (name: keyof typeof calendarMeta.dataAttrs, props: object) => {
        const emitted = Object.keys(props).filter((key) => key.startsWith('data-'));
        expect(declared(name)).toEqual(expect.arrayContaining(emitted));
      };
      check('root', p.root);
      check('prevTrigger', p.prevTrigger);
      check('nextTrigger', p.nextTrigger);
      check('viewTrigger', p.viewTrigger);
      check('grid', p.grid(def(p.layout.grids[0])));
      check('headCell', p.headCell(p.layout.weekdays[0] ?? { text: '', label: '', weekend: false }));
      for (const cell of p.layout.grids.flatMap((grid) => grid.weeks.flat())) check('cellTrigger', p.cellTrigger(cell));
    }
  });
});

describe('aria-selected', () => {
  const range = { start: day('2026-12-08'), end: day('2026-12-10') };
  const selected = (over: Partial<CalendarState>): string[] => {
    const p = parts(over);
    return cells(state(over))
      .filter((cell) => p.cell(cell)['aria-selected'] === 'true')
      .map((cell) => iso(cell.date));
  };

  it('is true on the selected day and false on every other cell, in every state', () => {
    for (const over of [{}, { readonly: true }, { disabled: true }]) {
      expect(selected({ ...over, value: day('2026-12-05') })).toEqual(['2026-12-05']);
      const p = parts({ ...over, value: day('2026-12-05') });
      expect(p.cell(cellAt(state({ value: day('2026-12-05') }), '2026-12-06'))['aria-selected']).toBe('false');
      expect(p.layout.grids).toHaveLength(1);
    }
  });

  it('is true on every cell of a range, also when disabled or read-only', () => {
    for (const over of [{}, { readonly: true }, { disabled: true }]) {
      expect(selected({ ...over, selection: 'range', value: range })).toEqual([
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
      ]);
    }
  });

  it('is said by the meta text of the cell', () => {
    expect(calendarMeta.roles.cell).toBe('gridcell');
  });
});

describe('the month and year views', () => {
  it('draws twelve months in three rows, with the first day of each month as data-value', () => {
    const p = parts({ view: 'month', value: day('2026-12-05') });
    expect(p.layout.heading).toBe('2026');
    expect(p.layout.weekdays).toEqual([]);
    const grid = def(p.layout.grids[0]);
    expect(grid.weeks.map((row) => row.length)).toEqual([4, 4, 4]);
    const december = def(def(grid.weeks[2])[3]);
    expect(p.cellTrigger(december)).toMatchObject({
      'data-value': '2026-12-01',
      'data-selected': '',
      'aria-label': 'Dec 2026',
    });
    expect(december.text).toBe('Dec');
    expect(p.grid(grid)['aria-labelledby']).toBe(p.heading.id);
  });

  it('starts the name of every 2026 en-US month cell with its visible text', () => {
    const cellsOfYear = def(buildLayout(state({ view: 'month' })).grids[0]).weeks.flat();
    expect(cellsOfYear).toHaveLength(12);
    for (const cell of cellsOfYear) expect(cell.label.startsWith(cell.text)).toBe(true);
    expect(cellsOfYear.map((cell) => cell.label)).toEqual([
      'Jan 2026',
      'Feb 2026',
      'Mar 2026',
      'Apr 2026',
      'May 2026',
      'Jun 2026',
      'Jul 2026',
      'Aug 2026',
      'Sep 2026',
      'Oct 2026',
      'Nov 2026',
      'Dec 2026',
    ]);
  });

  it('names a fa-IR month cell so that the name holds the visible text and the year in local digits', () => {
    const cell = def(def(buildLayout(state({ view: 'month', locale: 'fa-IR' })).grids[0]).weeks[0]?.[0]);
    // fa-IR writes the year before the month, so the name holds the text but does not start with it.
    expect(cell.label).toContain(cell.text);
    expect(cell.label).toMatch(/[۰-۹]{4}/);
    expect(cell.label.length).toBeGreaterThan(cell.text.length);
  });

  it('draws a page of 24 years that starts at a multiple of 24', () => {
    const p = parts({ view: 'year' });
    expect(p.layout.heading).toBe('2016 – 2039');
    const grid = def(p.layout.grids[0]);
    expect(grid.weeks).toHaveLength(6);
    expect(def(def(grid.weeks[0])[0]).text).toBe('2016');
    expect(p.cellTrigger(def(def(grid.weeks[0])[0]))['data-value']).toBe('2016-01-01');
    expect(p.cellTrigger(def(def(grid.weeks[5])[3]))['data-value']).toBe('2039-01-01');
    expect(p.cellTrigger(def(def(grid.weeks[4])[2]))['aria-label']).toBe('2034');
  });

  it('marks the focused period as the single tab stop and today as a period that holds it', () => {
    const p = parts({ view: 'month' });
    const stops = def(p.layout.grids[0])
      .weeks.flat()
      .filter((cell) => p.cellTrigger(cell).tabIndex === 0);
    expect(stops.map((cell) => iso(cell.date))).toEqual(['2026-12-01']);
    expect(
      def(p.layout.grids[0])
        .weeks.flat()
        .filter((cell) => cell.today),
    ).toHaveLength(1);
    const years = parts({ view: 'year' });
    const yearStops = def(years.layout.grids[0])
      .weeks.flat()
      .filter((cell) => years.cellTrigger(cell).tabIndex === 0);
    expect(yearStops.map((cell) => cell.text)).toEqual(['2026']);
  });

  it('disables a month or a year that is wholly outside min and max', () => {
    const months = buildLayout(state({ view: 'month', min: day('2026-03-15'), max: day('2026-10-02') }));
    const disabled = def(months.grids[0])
      .weeks.flat()
      .map((cell) => cell.disabled);
    expect(disabled).toEqual([true, true, false, false, false, false, false, false, false, false, true, true]);
    const years = buildLayout(state({ view: 'year', min: day('2020-01-01'), max: day('2030-12-31') }));
    const flat = def(years.grids[0]).weeks.flat();
    expect(flat.filter((cell) => !cell.disabled).map((cell) => cell.text)).toEqual([
      '2020',
      '2021',
      '2022',
      '2023',
      '2024',
      '2025',
      '2026',
      '2027',
      '2028',
      '2029',
      '2030',
    ]);
  });
});

describe('locale', () => {
  const head = (locale: string, over: Partial<CalendarState> = {}) => {
    const layout = buildLayout(state({ locale, ...over }));
    return {
      texts: layout.weekdays.map((w) => w.text),
      labels: layout.weekdays.map((w) => w.label),
      weekend: layout.weekdays.map((w) => w.weekend),
      first: iso(def(def(def(layout.grids[0]).weeks[0])[0]).date),
    };
  };

  it('en-US starts on Sunday with Saturday and Sunday as the weekend', () => {
    const result = head('en-US');
    expect(result.labels[0]).toBe('Sunday');
    expect(result.weekend).toEqual([true, false, false, false, false, false, true]);
    expect(result.first).toBe('2026-11-29');
  });

  it('de-DE starts on Monday', () => {
    const result = head('de-DE');
    expect(result.labels[0]).toBe('Montag');
    expect(result.weekend).toEqual([false, false, false, false, false, true, true]);
    expect(result.first).toBe('2026-11-30');
    expect(buildLayout(state({ locale: 'de-DE' })).heading).toBe('Dezember 2026');
  });

  it('fa-IR starts on Saturday, has Friday as the weekend and the Persian calendar', () => {
    const result = head('fa-IR');
    expect(result.first).toBe('2026-11-21');
    expect(result.weekend.filter(Boolean)).toHaveLength(1);
    expect(result.weekend[6]).toBe(true);
    const layout = buildLayout(state({ locale: 'fa-IR' }));
    expect(layout.heading).toContain('آذر');
    expect(layout.heading).toContain('۱۴۰۵');
    expect(def(def(def(layout.grids[0]).weeks[1])[0]).text).toMatch(/^[۰-۹]+$/);
  });

  it('lets firstDayOfWeek win over the locale', () => {
    expect(head('en-US', { firstDayOfWeek: 1 }).labels[0]).toBe('Monday');
    expect(head('de-DE', { firstDayOfWeek: 0 }).labels[0]).toBe('Sonntag');
    expect(head('fa-IR', { firstDayOfWeek: 1 }).first).toBe('2026-11-16');
  });

  it('writes weekday names narrow or short', () => {
    expect(head('en-US', { weekdayFormat: 'short' }).texts).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(head('en-US', { weekdayFormat: 'narrow' }).texts[1]).toBe('M');
  });
});

describe('labels', () => {
  const buttons = (over: Partial<CalendarState> = {}) => {
    const p = parts(over);
    return [p.prevTrigger['aria-label'], p.viewTrigger['aria-label'], p.nextTrigger['aria-label'], p.layout.heading];
  };

  it('uses the English defaults for each view', () => {
    expect(buttons()).toEqual([
      'Previous month',
      'December 2026, choose month and year',
      'Next month',
      'December 2026',
    ]);
    expect(buttons({ view: 'month' })).toEqual(['Previous year', '2026, choose date', 'Next year', '2026']);
    expect(buttons({ view: 'year' })).toEqual([
      'Previous 24 years',
      '2016 – 2039, choose date',
      'Next 24 years',
      '2016 – 2039',
    ]);
  });

  it('takes every key from CALENDAR_LABELS', () => {
    expect(Object.keys(CALENDAR_LABELS).sort()).toEqual([
      'chooseDate',
      'chooseMonthAndYear',
      'endDate',
      'nextMonth',
      'nextYear',
      'nextYears',
      'periodRange',
      'previousMonth',
      'previousYear',
      'previousYears',
      'startDate',
    ]);
  });

  it('replaces one key and keeps the others', () => {
    const labels = { previousMonth: 'Voriger Monat', chooseMonthAndYear: (period: string) => `${period} wählen` };
    expect(buttons({ labels })).toEqual(['Voriger Monat', 'December 2026 wählen', 'Next month', 'December 2026']);
  });

  it('passes the period to the function labels, including the year view heading', () => {
    const labels = { periodRange: (start: string, end: string) => `${start} bis ${end}` };
    expect(buttons({ view: 'year', labels })[3]).toBe('2016 bis 2039');
    expect(buttons({ numberOfMonths: 2, labels })[3]).toBe('December 2026 bis January 2027');
  });

  it('reaches the description of a range start and end', () => {
    const p = parts({
      selection: 'range',
      value: { start: day('2026-12-08'), end: day('2026-12-10') },
      labels: { startDate: 'Von', endDate: 'Bis' },
    });
    const start = p.cellDescription(
      cellAt(state({ selection: 'range', value: { start: day('2026-12-08'), end: day('2026-12-10') } }), '2026-12-08'),
    );
    expect(start?.text).toBe('Von');
    const end = p.cellDescription(
      cellAt(state({ selection: 'range', value: { start: day('2026-12-08'), end: day('2026-12-10') } }), '2026-12-10'),
    );
    expect(end?.text).toBe('Bis');
  });
});

describe('getInitialFocusedDate', () => {
  const today = day('2026-12-06');

  it('prefers the value, then the start date, then today', () => {
    expect(iso(getInitialFocusedDate({ value: day('1990-05-02'), startAt: day('2000-01-01'), today }))).toBe(
      '1990-05-02',
    );
    expect(iso(getInitialFocusedDate({ value: { start: day('2026-12-02'), end: day('2026-12-04') }, today }))).toBe(
      '2026-12-02',
    );
    expect(iso(getInitialFocusedDate({ startAt: day('2000-01-01'), today }))).toBe('2000-01-01');
    expect(iso(getInitialFocusedDate({ today }))).toBe('2026-12-06');
  });

  it('clamps to min and max and drops the time', () => {
    expect(iso(getInitialFocusedDate({ today, max: day('2026-12-01') }))).toBe('2026-12-01');
    expect(iso(getInitialFocusedDate({ today, min: day('2027-01-05') }))).toBe('2027-01-05');
    expect(getInitialFocusedDate({ value: new Date(2026, 11, 5, 14, 30), today }).getHours()).toBe(0);
  });
});

describe('purity', () => {
  it('gives equal results for equal state, with no clock read', () => {
    const spy = vi.spyOn(Date, 'now');
    const a = buildLayout(state());
    const b = buildLayout(state());
    expect(a).toEqual(b);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('keeps the CalendarCellState type usable by an adapter', () => {
    const cell: CalendarCellState = cellAt(state(), '2026-12-05');
    expect(cell.date.getFullYear()).toBe(2026);
  });
});
