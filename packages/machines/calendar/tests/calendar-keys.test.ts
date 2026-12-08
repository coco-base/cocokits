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

type Row = readonly [name: string, start: string, key: string, shift: boolean, expected: string];

const check = (over: Partial<CalendarState>, rows: readonly Row[]) => {
  for (const [name, start, key, shift, expected] of rows) {
    const result = press(state({ ...over, focusedDate: day(start) }), key, shift);
    expect(focused(result), `${name}: ${key} from ${start}`).toBe(expected);
  }
};

describe('keyboard in the day view', () => {
  it('moves the focused date by the rows of the Keyboard table', () => {
    check({}, [
      ['previous day', '2026-12-05', 'ArrowLeft', false, '2026-12-04'],
      ['next day', '2026-12-05', 'ArrowRight', false, '2026-12-06'],
      ['previous week', '2026-12-05', 'ArrowUp', false, '2026-11-28'],
      ['next week', '2026-12-05', 'ArrowDown', false, '2026-12-12'],
      ['first of the week', '2026-12-02', 'Home', false, '2026-11-29'],
      ['last of the week', '2026-12-02', 'End', false, '2026-12-05'],
      ['next month', '2026-12-05', 'PageDown', false, '2027-01-05'],
      ['previous month', '2026-12-05', 'PageUp', false, '2026-11-05'],
      ['next year', '2026-12-05', 'PageDown', true, '2027-12-05'],
      ['previous year', '2026-12-05', 'PageUp', true, '2025-12-05'],
    ]);
  });

  it('works from the first day, the last day and across a month edge', () => {
    check({}, [
      ['first day goes back', '2026-12-01', 'ArrowLeft', false, '2026-11-30'],
      ['last day goes on', '2026-12-31', 'ArrowRight', false, '2027-01-01'],
      ['first day, up', '2026-12-01', 'ArrowUp', false, '2026-11-24'],
      ['last day, down', '2026-12-31', 'ArrowDown', false, '2027-01-07'],
    ]);
  });

  it('clamps the day to the length of the target month', () => {
    check({}, [
      ['31 January to February', '2026-01-31', 'PageDown', false, '2026-02-28'],
      ['31 March back', '2026-03-31', 'PageUp', false, '2026-02-28'],
      ['leap day by year', '2028-02-29', 'PageDown', true, '2029-02-28'],
      ['leap day back', '2028-02-29', 'PageUp', true, '2027-02-28'],
    ]);
  });

  it('starts the week on the config, then the locale', () => {
    check({ firstDayOfWeek: 1 }, [['Monday start', '2026-12-05', 'Home', false, '2026-11-30']]);
    check({ locale: 'de-DE' }, [['de-DE start', '2026-12-05', 'Home', false, '2026-11-30']]);
    check({ locale: 'fa-IR' }, [['fa-IR start', '2026-12-05', 'End', false, '2026-12-11']]);
  });

  it('stops at min and max', () => {
    const bounds = { min: day('2026-12-01'), max: day('2026-12-20') };
    check(bounds, [
      ['at min, left', '2026-12-01', 'ArrowLeft', false, '2026-12-01'],
      ['near min, up', '2026-12-03', 'ArrowUp', false, '2026-12-01'],
      ['near min, page up', '2026-12-10', 'PageUp', false, '2026-12-01'],
      ['at max, right', '2026-12-20', 'ArrowRight', false, '2026-12-20'],
      ['near max, down', '2026-12-18', 'ArrowDown', false, '2026-12-20'],
      ['near max, end', '2026-12-17', 'End', false, '2026-12-19'],
      ['near max, page down', '2026-12-10', 'PageDown', false, '2026-12-20'],
    ]);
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
  it('moves by cells and rows in the month view', () => {
    check({ view: 'month' }, [
      ['one back', '2026-12-05', 'ArrowLeft', false, '2026-11-05'],
      ['one on', '2026-03-05', 'ArrowRight', false, '2026-04-05'],
      ['one row up', '2026-12-05', 'ArrowUp', false, '2026-08-05'],
      ['one row down', '2026-03-05', 'ArrowDown', false, '2026-07-05'],
      ['first month', '2026-12-05', 'Home', false, '2026-01-05'],
      ['last month', '2026-03-05', 'End', false, '2026-12-05'],
      ['next year', '2026-12-05', 'PageDown', false, '2027-12-05'],
      ['previous year', '2026-12-05', 'PageUp', false, '2025-12-05'],
      ['ten years', '2026-12-05', 'PageDown', true, '2036-12-05'],
      ['ten years back', '2026-12-05', 'PageUp', true, '2016-12-05'],
      ['clamps 31 January', '2026-01-31', 'ArrowRight', false, '2026-02-28'],
    ]);
  });

  it('moves by cells, rows and pages in the year view', () => {
    check({ view: 'year' }, [
      ['one back', '2026-12-05', 'ArrowLeft', false, '2025-12-05'],
      ['one on', '2026-12-05', 'ArrowRight', false, '2027-12-05'],
      ['one row up', '2026-12-05', 'ArrowUp', false, '2022-12-05'],
      ['one row down', '2026-12-05', 'ArrowDown', false, '2030-12-05'],
      ['first of the page', '2026-12-05', 'Home', false, '2016-12-05'],
      ['last of the page', '2026-12-05', 'End', false, '2039-12-05'],
      ['next page', '2026-12-05', 'PageDown', false, '2050-12-05'],
      ['previous page', '2026-12-05', 'PageUp', false, '2002-12-05'],
      ['ten pages', '2026-12-05', 'PageDown', true, '2266-12-05'],
    ]);
  });

  it('stops at min and max in both views', () => {
    check({ view: 'month', min: day('2026-03-10') }, [['month min', '2026-04-20', 'ArrowLeft', false, '2026-03-20']]);
    check({ view: 'month', min: day('2026-03-25') }, [
      ['month min day', '2026-04-20', 'ArrowLeft', false, '2026-03-25'],
    ]);
    check({ view: 'year', max: day('2030-06-01') }, [['year max', '2029-12-05', 'PageDown', false, '2030-06-01']]);
  });
});

describe('keyboard with the Persian calendar', () => {
  const fa = { locale: 'fa-IR' };

  it('clamps 30 Esfand 1403 by the length of the target month', () => {
    check(fa, [
      ['next month: 30 Farvardin', '2025-03-20', 'PageDown', false, '2025-04-19'],
      ['previous month: 30 Bahman', '2025-03-20', 'PageUp', false, '2025-02-18'],
      ['next year: 29 Esfand 1404', '2025-03-20', 'PageDown', true, '2026-03-20'],
      ['previous year: 29 Esfand 1402', '2025-03-20', 'PageUp', true, '2024-03-19'],
    ]);
  });

  it('keeps the Persian month order across 31 December 2026', () => {
    check(fa, [
      ['Dey 10 to Bahman 10', '2026-12-31', 'PageDown', false, '2027-01-30'],
      ['Dey 10 to Azar 10', '2026-12-31', 'PageUp', false, '2026-12-01'],
    ]);
  });

  it('moves by Persian months and years in the month and year views', () => {
    check({ ...fa, view: 'month' }, [['Home is Farvardin', '2026-12-06', 'Home', false, '2026-04-04']]);
    check({ ...fa, view: 'year' }, [['Home is 1392', '2026-12-06', 'Home', false, '2013-12-06']]);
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
