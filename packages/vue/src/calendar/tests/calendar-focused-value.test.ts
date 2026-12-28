// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { CalendarRoot, RangeCalendarRoot, type CalendarView } from '../index';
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

  it('a bound view wins over defaultView', async () => {
    const view = ref<CalendarView>('month');
    mountView(() => make({ view: view.value, defaultView: 'year', 'onUpdate:view': vi.fn() }));
    expect(shownView()).toBe('month');
    view.value = 'day';
    await nextTick();
    expect(shownView()).toBe('day');
    await userEvent.click(viewTrigger());
    expect(shownView()).toBe('day');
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
