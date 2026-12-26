import { describe, expect, it, vi } from 'vitest';
import {
  buildLayout,
  calendarKeymap,
  calendarMeta,
  getCalendarProps,
  resolveVisibleStart,
  type CalendarEvent,
  type CalendarState,
} from '../index';
import { click, day, focused, iso, press, run, state, def } from './helpers';

interface Row {
  name: string;
  start: string;
  key: string;
  shift: boolean;
  expected: string;
  over?: Partial<CalendarState>;
}

const title = '$name: $key from $start goes to $expected';
const check =
  (over: Partial<CalendarState> = {}) =>
  (row: Row) => {
    const result = press(state({ ...over, ...row.over, focusedDate: day(row.start) }), row.key, row.shift);
    expect(focused(result)).toBe(row.expected);
  };

describe('keyboard in the day view', () => {
  describe('moves the focused date by the rows of the Keyboard table', () => {
    it.each([
      { name: 'previous day', start: '2026-12-05', key: 'ArrowLeft', shift: false, expected: '2026-12-04' },
      { name: 'next day', start: '2026-12-05', key: 'ArrowRight', shift: false, expected: '2026-12-06' },
      { name: 'previous week', start: '2026-12-05', key: 'ArrowUp', shift: false, expected: '2026-11-28' },
      { name: 'next week', start: '2026-12-05', key: 'ArrowDown', shift: false, expected: '2026-12-12' },
      { name: 'first of the week', start: '2026-12-02', key: 'Home', shift: false, expected: '2026-11-29' },
      { name: 'last of the week', start: '2026-12-02', key: 'End', shift: false, expected: '2026-12-05' },
      { name: 'next month', start: '2026-12-05', key: 'PageDown', shift: false, expected: '2027-01-05' },
      { name: 'previous month', start: '2026-12-05', key: 'PageUp', shift: false, expected: '2026-11-05' },
      { name: 'next year', start: '2026-12-05', key: 'PageDown', shift: true, expected: '2027-12-05' },
      { name: 'previous year', start: '2026-12-05', key: 'PageUp', shift: true, expected: '2025-12-05' },
    ])(title, check());
  });

  describe('works from the first day, the last day and across a month edge', () => {
    it.each([
      { name: 'first day goes back', start: '2026-12-01', key: 'ArrowLeft', shift: false, expected: '2026-11-30' },
      { name: 'last day goes on', start: '2026-12-31', key: 'ArrowRight', shift: false, expected: '2027-01-01' },
      { name: 'first day, up', start: '2026-12-01', key: 'ArrowUp', shift: false, expected: '2026-11-24' },
      { name: 'last day, down', start: '2026-12-31', key: 'ArrowDown', shift: false, expected: '2027-01-07' },
    ])(title, check());
  });

  describe('clamps the day to the length of the target month', () => {
    it.each([
      { name: '31 January to February', start: '2026-01-31', key: 'PageDown', shift: false, expected: '2026-02-28' },
      { name: '31 March back', start: '2026-03-31', key: 'PageUp', shift: false, expected: '2026-02-28' },
      { name: 'leap day by year', start: '2028-02-29', key: 'PageDown', shift: true, expected: '2029-02-28' },
      { name: 'leap day back', start: '2028-02-29', key: 'PageUp', shift: true, expected: '2027-02-28' },
    ])(title, check());
  });

  describe('starts the week on the config, then the locale', () => {
    it.each<Row>([
      {
        name: 'Monday start',
        start: '2026-12-05',
        key: 'Home',
        shift: false,
        expected: '2026-11-30',
        over: { firstDayOfWeek: 1 },
      },
      {
        name: 'de-DE start',
        start: '2026-12-05',
        key: 'Home',
        shift: false,
        expected: '2026-11-30',
        over: { locale: 'de-DE' },
      },
      {
        name: 'fa-IR start',
        start: '2026-12-05',
        key: 'End',
        shift: false,
        expected: '2026-12-11',
        over: { locale: 'fa-IR' },
      },
    ])(title, check());
  });

  describe('stops at min and max', () => {
    const bounds = { min: day('2026-12-01'), max: day('2026-12-20') };

    it.each([
      { name: 'at min, left', start: '2026-12-01', key: 'ArrowLeft', shift: false, expected: '2026-12-01' },
      { name: 'near min, up', start: '2026-12-03', key: 'ArrowUp', shift: false, expected: '2026-12-01' },
      { name: 'near min, page up', start: '2026-12-10', key: 'PageUp', shift: false, expected: '2026-12-01' },
      { name: 'at max, right', start: '2026-12-20', key: 'ArrowRight', shift: false, expected: '2026-12-20' },
      { name: 'near max, down', start: '2026-12-18', key: 'ArrowDown', shift: false, expected: '2026-12-20' },
      { name: 'near max, end', start: '2026-12-17', key: 'End', shift: false, expected: '2026-12-19' },
      { name: 'near max, page down', start: '2026-12-10', key: 'PageDown', shift: false, expected: '2026-12-20' },
    ])(title, check(bounds));
  });

  it('reports nothing when the key cannot move the date', () => {
    const at = state({ min: day('2026-12-01'), focusedDate: day('2026-12-01') });
    expect(run(at, { type: 'CELL.KEY', key: 'ArrowLeft', shiftKey: false, event: new Event('x') }).change).toEqual({});
  });

  it('pages the visible months when the date leaves them, and keeps them when it does not', () => {
    const start = state({ focusedDate: day('2026-12-31') });
    const forward = press(start, 'ArrowRight');
    expect(iso(resolveVisibleStart(forward))).toBe('2027-01-01');
    const inside = press(state({ focusedDate: day('2026-12-05'), visibleStart: day('2026-12-01') }), 'ArrowRight');
    expect(iso(resolveVisibleStart(inside))).toBe('2026-12-01');
    const two = press(
      state({ focusedDate: day('2027-01-31'), numberOfMonths: 2, visibleStart: day('2026-12-01') }),
      'ArrowRight',
    );
    expect(iso(resolveVisibleStart(two))).toBe('2027-01-01');
    const back = press(
      state({ focusedDate: day('2026-12-01'), numberOfMonths: 2, visibleStart: day('2026-12-01') }),
      'ArrowLeft',
    );
    expect(iso(resolveVisibleStart(back))).toBe('2026-11-01');
  });
});

describe('keyboard in the month and year views', () => {
  describe('moves by cells and rows in the month view', () => {
    it.each([
      { name: 'one back', start: '2026-12-05', key: 'ArrowLeft', shift: false, expected: '2026-11-05' },
      { name: 'one on', start: '2026-03-05', key: 'ArrowRight', shift: false, expected: '2026-04-05' },
      { name: 'one row up', start: '2026-12-05', key: 'ArrowUp', shift: false, expected: '2026-08-05' },
      { name: 'one row down', start: '2026-03-05', key: 'ArrowDown', shift: false, expected: '2026-07-05' },
      { name: 'first month', start: '2026-12-05', key: 'Home', shift: false, expected: '2026-01-05' },
      { name: 'last month', start: '2026-03-05', key: 'End', shift: false, expected: '2026-12-05' },
      { name: 'next year', start: '2026-12-05', key: 'PageDown', shift: false, expected: '2027-12-05' },
      { name: 'previous year', start: '2026-12-05', key: 'PageUp', shift: false, expected: '2025-12-05' },
      { name: 'ten years', start: '2026-12-05', key: 'PageDown', shift: true, expected: '2036-12-05' },
      { name: 'ten years back', start: '2026-12-05', key: 'PageUp', shift: true, expected: '2016-12-05' },
      { name: 'clamps 31 January', start: '2026-01-31', key: 'ArrowRight', shift: false, expected: '2026-02-28' },
    ])(title, check({ view: 'month' }));
  });

  describe('moves by cells, rows and pages in the year view', () => {
    it.each([
      { name: 'one back', start: '2026-12-05', key: 'ArrowLeft', shift: false, expected: '2025-12-05' },
      { name: 'one on', start: '2026-12-05', key: 'ArrowRight', shift: false, expected: '2027-12-05' },
      { name: 'one row up', start: '2026-12-05', key: 'ArrowUp', shift: false, expected: '2022-12-05' },
      { name: 'one row down', start: '2026-12-05', key: 'ArrowDown', shift: false, expected: '2030-12-05' },
      { name: 'first of the page', start: '2026-12-05', key: 'Home', shift: false, expected: '2016-12-05' },
      { name: 'last of the page', start: '2026-12-05', key: 'End', shift: false, expected: '2039-12-05' },
      { name: 'next page', start: '2026-12-05', key: 'PageDown', shift: false, expected: '2050-12-05' },
      { name: 'previous page', start: '2026-12-05', key: 'PageUp', shift: false, expected: '2002-12-05' },
      { name: 'ten pages', start: '2026-12-05', key: 'PageDown', shift: true, expected: '2266-12-05' },
    ])(title, check({ view: 'year' }));
  });

  describe('stops at min and max in both views', () => {
    it.each<Row>([
      {
        name: 'month min',
        start: '2026-04-20',
        key: 'ArrowLeft',
        shift: false,
        expected: '2026-03-20',
        over: { view: 'month', min: day('2026-03-10') },
      },
      {
        name: 'month min day',
        start: '2026-04-20',
        key: 'ArrowLeft',
        shift: false,
        expected: '2026-03-25',
        over: { view: 'month', min: day('2026-03-25') },
      },
      {
        name: 'year max',
        start: '2029-12-05',
        key: 'PageDown',
        shift: false,
        expected: '2030-06-01',
        over: { view: 'year', max: day('2030-06-01') },
      },
    ])(title, check());
  });
});

describe('keyboard with the Persian calendar', () => {
  const fa = { locale: 'fa-IR' };

  describe('clamps 30 Esfand 1403 by the length of the target month', () => {
    it.each([
      { name: 'next month: 30 Farvardin', start: '2025-03-20', key: 'PageDown', shift: false, expected: '2025-04-19' },
      { name: 'previous month: 30 Bahman', start: '2025-03-20', key: 'PageUp', shift: false, expected: '2025-02-18' },
      { name: 'next year: 29 Esfand 1404', start: '2025-03-20', key: 'PageDown', shift: true, expected: '2026-03-20' },
      {
        name: 'previous year: 29 Esfand 1402',
        start: '2025-03-20',
        key: 'PageUp',
        shift: true,
        expected: '2024-03-19',
      },
    ])(title, check(fa));
  });

  describe('keeps the Persian month order across 31 December 2026', () => {
    it.each([
      { name: 'Dey 10 to Bahman 10', start: '2026-12-31', key: 'PageDown', shift: false, expected: '2027-01-30' },
      { name: 'Dey 10 to Azar 10', start: '2026-12-31', key: 'PageUp', shift: false, expected: '2026-12-01' },
    ])(title, check(fa));
  });

  describe('moves by Persian months and years in the month and year views', () => {
    it.each<Row>([
      {
        name: 'Home is Farvardin',
        start: '2026-12-06',
        key: 'Home',
        shift: false,
        expected: '2026-04-04',
        over: { ...fa, view: 'month' },
      },
      {
        name: 'Home is 1392',
        start: '2026-12-06',
        key: 'Home',
        shift: false,
        expected: '2013-12-06',
        over: { ...fa, view: 'year' },
      },
    ])(title, check());
  });
});

describe('the keymap and the meta agree', () => {
  const isNative = (action: string): boolean => /\bNative\b/.test(action);

  it('has a meta row for every binding', () => {
    for (const binding of calendarKeymap) {
      const row = calendarMeta.keyboard.find((entry) => entry.key === binding.row && entry.context === binding.context);
      expect(row, `${binding.row} (${binding.context})`).toBeDefined();
    }
  });

  it('has a binding for every meta row that is not native', () => {
    for (const row of calendarMeta.keyboard.filter((entry) => !isNative(entry.action))) {
      const binding = calendarKeymap.find((entry) => entry.row === row.key && entry.context === row.context);
      expect(binding, `${row.key} (${row.context})`).toBeDefined();
    }
  });

  it('names no key twice for the same view and shift', () => {
    const seen = new Set<string>();
    for (const binding of calendarKeymap) {
      for (const key of binding.keys) {
        for (const view of binding.views) {
          const id = `${binding.part}|${view}|${key}|${String(binding.shift ?? false)}`;
          expect(seen.has(id), id).toBe(false);
          seen.add(id);
        }
      }
    }
  });
});

describe('handlers', () => {
  const key = (name: string, over: Partial<KeyboardEvent> = {}) => {
    const preventDefault = vi.fn();
    const event = {
      key: name,
      shiftKey: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      isComposing: false,
      defaultPrevented: false,
      preventDefault,
      ...over,
    } as unknown as KeyboardEvent;
    return { event, preventDefault };
  };
  const trigger = (send: (event: CalendarEvent) => void, over: Partial<CalendarState> = {}) => {
    const current = state(over);
    const p = getCalendarProps(current, send);
    const cell = def(
      buildLayout(current)
        .grids.flatMap((grid) => grid.weeks.flat())
        .find((c) => iso(c.date) === '2026-12-05'),
    );
    return { p, props: p.cellTrigger(cell) };
  };

  it('sends a handled key and consumes it', () => {
    const send = vi.fn();
    const { event, preventDefault } = key('ArrowRight');
    trigger(send).props.onKeyDown(event);
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'CELL.KEY', key: 'ArrowRight', shiftKey: false }),
    );
  });

  it('ignores an unhandled key, a modified key, a vetoed key and an IME composition', () => {
    for (const { event, preventDefault } of [
      key('a'),
      key('Enter'),
      key('Tab'),
      key('ArrowRight', { ctrlKey: true }),
      key('ArrowRight', { shiftKey: true }),
      key('ArrowRight', { defaultPrevented: true }),
      key('ArrowRight', { isComposing: true }),
    ]) {
      const send = vi.fn();
      trigger(send).props.onKeyDown(event);
      expect(send).not.toHaveBeenCalled();
      expect(preventDefault).not.toHaveBeenCalled();
    }
  });

  it('handles Escape on the root only while a range has an anchor, and then consumes it', () => {
    const withoutAnchor = vi.fn();
    const plain = key('Escape');
    getCalendarProps(state({ selection: 'range' }), withoutAnchor).root.onKeyDown(plain.event);
    expect(withoutAnchor).not.toHaveBeenCalled();
    expect(plain.preventDefault).not.toHaveBeenCalled();

    const send = vi.fn();
    const consumed = key('Escape');
    getCalendarProps(state({ selection: 'range', anchor: day('2026-12-02') }), send).root.onKeyDown(consumed.event);
    expect(consumed.preventDefault).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: 'ROOT.ESCAPE' }));
  });

  it('sends a click, and a preview on pointer and focus', () => {
    const send = vi.fn<(event: CalendarEvent) => void>();
    const { props } = trigger(send);
    props.onClick(new Event('click'));
    props.onPointerEnter();
    props.onFocus();
    expect(send.mock.calls.map(([sent]) => sent.type)).toEqual(['CELL.CLICK', 'CELL.PREVIEW', 'CELL.PREVIEW']);
    const vetoed = vi.fn();
    const veto = new Event('click', { cancelable: true });
    veto.preventDefault();
    trigger(vetoed).props.onClick(veto);
    expect(vetoed).not.toHaveBeenCalled();
  });

  it('keeps a click on a cell in the month view from choosing the wrong period', () => {
    const { change } = click(state({ view: 'month' }), '2026-03-01');
    expect(iso(def(change.focusedDate))).toBe('2026-03-05');
    expect(change.view).toBe('day');
  });
});
