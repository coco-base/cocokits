// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, nextTick, ref, shallowRef, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { CalendarRoot, RangeCalendarRoot, type CalendarView, type DateRange } from '../index';
import { day, example, heading, next, query, tabStop, viewTrigger } from './fixtures';

afterEach(cleanup);

/** The two roots without a start date, so a test decides what they start on. */
const roots = [
  ['Calendar', (props: Record<string, unknown>): VNode => h(CalendarRoot, { 'aria-label': 'Date', ...props })],
  [
    'Range calendar',
    (props: Record<string, unknown>): VNode => h(RangeCalendarRoot, { 'aria-label': 'Trip', ...props }),
  ],
] as const;

const focusStop = (): string | null => tabStop()?.getAttribute('data-value') ?? null;
const shownView = (): string | null => query('.cck-calendar').getAttribute('data-view');

describe.each(roots)('%s focusedValue and defaultFocusedValue', (_name, make) => {
  it('opens on the month of defaultFocusedValue when there is no value', () => {
    mountView(() => make({ defaultFocusedValue: new Date(2027, 2, 9) }));
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
  });

  it('takes an ISO string for defaultFocusedValue', () => {
    mountView(() => make({ defaultFocusedValue: '2027-03-09' }));
    expect(focusStop()).toBe('2027-03-09');
  });

  it('a bound focusedValue moves the calendar and reports nothing', async () => {
    const onFocus = vi.fn();
    const focused = ref(new Date(2026, 11, 6));
    mountView(() => make({ focusedValue: focused.value, 'onUpdate:focusedValue': onFocus }));
    expect(focusStop()).toBe('2026-12-06');
    focused.value = new Date(2027, 2, 9);
    await nextTick();
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
    expect(onFocus).not.toHaveBeenCalled();
  });

  it('v-model:focused-value works', async () => {
    const focused = ref(new Date(2026, 11, 6));
    // The template compiler writes `v-model:focused-value` as these two attributes.
    mountView(() =>
      make({
        'focused-value': focused.value,
        'onUpdate:focusedValue': (date: Date) => {
          focused.value = date;
        },
      }),
    );
    await userEvent.click(next());
    expect([focused.value.getFullYear(), focused.value.getMonth(), focused.value.getDate()]).toEqual([2027, 0, 6]);
    expect(focusStop()).toBe('2027-01-06');
  });

  it('keeps the modifiers of the model off the DOM', () => {
    mountView(() => make({ focusedValue: new Date(2026, 11, 6), focusedValueModifiers: { lazy: true } }));
    const names = query('.cck-calendar').getAttributeNames();
    expect(names.filter((name) => name.startsWith('focused'))).toEqual([]);
  });

  it('defaultView="year" shows the years and the user can go down to the days', async () => {
    mountView(() => make({ defaultFocusedValue: '2026-12-06', defaultView: 'year' }));
    expect(shownView()).toBe('year');
    await userEvent.click(day('2027-01-01'));
    expect(shownView()).toBe('month');
    await userEvent.click(day('2027-03-01'));
    expect(shownView()).toBe('day');
    expect(heading()).toBe('March 2027');
  });

  it('a bound view wins over defaultView, and a view of the user shows at once', async () => {
    const view = ref<CalendarView>('month');
    mountView(() => make({ view: view.value, defaultView: 'year', 'onUpdate:view': vi.fn() }));
    expect(shownView()).toBe('month');
    view.value = 'day';
    await nextTick();
    expect(shownView()).toBe('day');
    await userEvent.click(viewTrigger());
    expect(shownView()).toBe('year');
  });
});

describe('Calendar value and defaultFocusedValue', () => {
  it('the value wins over defaultFocusedValue', () => {
    mountView(() => example({ defaultValue: '2027-03-09', defaultFocusedValue: '2026-12-20' }));
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
  });

  it('the start of a range wins over defaultFocusedValue', () => {
    mountView(() =>
      h(RangeCalendarRoot, {
        'aria-label': 'Trip',
        defaultValue: { start: '2027-03-09', end: '2027-04-02' },
        defaultFocusedValue: '2026-12-20',
      }),
    );
    expect(focusStop()).toBe('2027-03-09');
  });
});

/** The two roots with a value that starts on a day of `month` (0 is January) 2027. */
const valueRoots = [
  ['Calendar', roots[0][1], (month: number, date: number): Date | DateRange => new Date(2027, month, date)],
  [
    'Range calendar',
    roots[1][1],
    (month: number, date: number): Date | DateRange => ({
      start: new Date(2027, month, date),
      end: new Date(2027, month + 1, date),
    }),
  ],
] as const;

describe.each(valueRoots)('%s focused date that follows the value', (_name, make, valueOn) => {
  /** Mounts the root with a value the test writes, and returns it with the listener of the focused date. */
  function mountFollowing(props: Record<string, unknown> = {}) {
    const value = shallowRef<Date | DateRange | null>(null);
    const onFocus = vi.fn();
    mountView(() =>
      make({
        modelValue: value.value,
        'onUpdate:modelValue': (written: Date | DateRange) => {
          value.value = written;
        },
        defaultFocusedValue: '2026-12-06',
        'onUpdate:focusedValue': onFocus,
        ...props,
      }),
    );
    const write = async (written: Date | DateRange | null): Promise<void> => {
      value.value = written;
      await nextTick();
    };
    return { onFocus, write };
  }

  it('shows the month of a value written after mount, and its day has the tab stop', async () => {
    const { write } = mountFollowing();
    await write(valueOn(2, 9));
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
    await write(valueOn(5, 3));
    expect(focusStop()).toBe('2027-06-03');
  });

  it('reports no focused date while it follows', async () => {
    const { onFocus, write } = mountFollowing();
    await write(valueOn(2, 9));
    await write(null);
    expect(onFocus).not.toHaveBeenCalled();
  });

  it('a new value does not move the calendar after ArrowRight', async () => {
    const { write } = mountFollowing();
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    await write(valueOn(2, 9));
    expect(heading()).toBe('December 2026');
    expect(focusStop()).toBe('2026-12-07');
  });

  it('a new value does not move the calendar after a page button', async () => {
    const { write } = mountFollowing();
    await userEvent.click(next());
    await write(valueOn(2, 9));
    expect(heading()).toBe('January 2027');
    expect(focusStop()).toBe('2027-01-06');
  });

  it('a pick of the already focused day does not count as a move', async () => {
    const { onFocus, write } = mountFollowing();
    await userEvent.click(day('2026-12-06'));
    expect(onFocus).not.toHaveBeenCalled();
    await write(valueOn(2, 9));
    expect(focusStop()).toBe('2027-03-09');
  });

  it('goes back to defaultFocusedValue when the value is cleared before a move', async () => {
    const { write } = mountFollowing();
    await write(valueOn(2, 9));
    await write(null);
    expect(focusStop()).toBe('2026-12-06');
  });

  it('goes back to today when the value is cleared and there is no defaultFocusedValue', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 20) });
    try {
      const { write } = mountFollowing({ defaultFocusedValue: undefined });
      await write(valueOn(2, 9));
      expect(focusStop()).toBe('2027-03-09');
      await write(null);
      expect(focusStop()).toBe('2026-11-20');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a bound focusedValue is not moved by a value', async () => {
    const { write } = mountFollowing({ focusedValue: new Date(2026, 11, 20) });
    await write(valueOn(2, 9));
    expect(heading()).toBe('December 2026');
    expect(focusStop()).toBe('2026-12-20');
  });
});

describe('Calendar start that changes before the first move', () => {
  it('reads defaultFocusedValue, min and max again until the user moves the focused date', async () => {
    const start = ref('2026-12-06');
    const max = ref('2027-12-31');
    mountView(() => example({ defaultFocusedValue: start.value, max: max.value }));
    start.value = '2027-03-09';
    await nextTick();
    expect(focusStop()).toBe('2027-03-09');
    max.value = '2027-02-15';
    await nextTick();
    expect(focusStop()).toBe('2027-02-15');
    await userEvent.click(day('2027-02-10'));
    start.value = '2026-12-06';
    await nextTick();
    expect(focusStop()).toBe('2027-02-10');
  });
});
