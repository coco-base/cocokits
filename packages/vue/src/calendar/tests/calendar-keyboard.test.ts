// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountView, view } from '../../internal/tests/mount-helpers';
import { day, example, focusedDay, heading, next, prev, query, tabStop } from './fixtures';

afterEach(cleanup);

/** A key press: the keys and the cell that then holds the focus. */
interface KeyRow {
  readonly name: string;
  readonly keys: string;
  readonly expected: string;
}

/** A key press in the month or the year view, which also shows a heading after it. */
interface PagedKeyRow extends KeyRow {
  readonly heading: string;
}

/** Each row: keys pressed on the day button 2026-12-06, and the day that then holds the focus. */
const DAY_KEYS: readonly KeyRow[] = [
  { name: 'ArrowRight', keys: '{ArrowRight}', expected: '2026-12-07' },
  { name: 'ArrowLeft', keys: '{ArrowLeft}', expected: '2026-12-05' },
  { name: 'ArrowDown', keys: '{ArrowDown}', expected: '2026-12-13' },
  { name: 'ArrowUp', keys: '{ArrowUp}', expected: '2026-11-29' },
  { name: 'Home (first day of the week)', keys: '{Home}', expected: '2026-12-06' },
  { name: 'End (last day of the week)', keys: '{End}', expected: '2026-12-12' },
  { name: 'PageDown (next month)', keys: '{PageDown}', expected: '2027-01-06' },
  { name: 'PageUp (previous month)', keys: '{PageUp}', expected: '2026-11-06' },
  { name: 'Shift+PageDown (next year)', keys: '{Shift>}{PageDown}{/Shift}', expected: '2027-12-06' },
  { name: 'Shift+PageUp (previous year)', keys: '{Shift>}{PageUp}{/Shift}', expected: '2025-12-06' },
];

describe('Calendar keyboard in the day view', () => {
  it.each(DAY_KEYS)('$name moves the focus to the new day', async ({ keys, expected }) => {
    mountView(() => example());
    day('2026-12-06').focus();
    await userEvent.keyboard(keys);
    expect(focusedDay()).toBe(expected);
    expect(tabStop()).toBe(document.activeElement);
  });

  it('pages the months when the focus leaves them and keeps the focus on the cell', async () => {
    mountView(() => example());
    await userEvent.click(day('2026-12-31'));
    await userEvent.keyboard('{ArrowRight}');
    expect(heading()).toBe('January 2027');
    expect(focusedDay()).toBe('2027-01-01');
  });

  it('clamps the day to the length of the month on Page Down', async () => {
    mountView(() => example({ defaultFocusedValue: new Date(2027, 0, 31) }));
    day('2027-01-31').focus();
    await userEvent.keyboard('{PageDown}');
    expect(focusedDay()).toBe('2027-02-28');
  });

  it('stops at min and max', async () => {
    mountView(() => example({ min: '2026-12-05', max: '2026-12-07' }));
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(focusedDay()).toBe('2026-12-07');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(focusedDay()).toBe('2026-12-05');
  });

  it('picks the focused day with Enter and with Space', async () => {
    const onUpdate = vi.fn();
    mountView(() => example({ 'onUpdate:modelValue': onUpdate }));
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(day('2026-12-07').hasAttribute('data-selected')).toBe(true);
    await userEvent.keyboard('{ArrowRight} ');
    expect(day('2026-12-08').hasAttribute('data-selected')).toBe(true);
    expect(onUpdate).toHaveBeenCalledTimes(2);
  });
});

describe('Calendar keyboard in the year and month views', () => {
  async function openYears(): Promise<void> {
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
  }

  it('moves by cell and by row, and pages by 24 years', async () => {
    mountView(() => example());
    await openYears();
    expect(tabStop()?.getAttribute('data-value')).toBe('2026-01-01');
    tabStop()?.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focusedDay()).toBe('2027-01-01');
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedDay()).toBe('2031-01-01');
    await userEvent.keyboard('{Home}');
    expect(focusedDay()).toBe('2016-01-01');
    await userEvent.keyboard('{End}');
    expect(focusedDay()).toBe('2039-01-01');
    await userEvent.keyboard('{PageDown}');
    expect(heading()).toBe('2040 – 2063');
    expect(focusedDay()).toBe('2063-01-01');
  });

  it('opens the month view of a year with Enter, and the day view of a month, keeping the focus on a cell', async () => {
    mountView(() => example());
    await openYears();
    tabStop()?.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(query('.cck-calendar').getAttribute('data-view')).toBe('month');
    expect(heading()).toBe('2027');
    expect(focusedDay()).toBe('2027-12-01');
    await userEvent.keyboard('{ArrowLeft}{Enter}');
    expect(query('.cck-calendar').getAttribute('data-view')).toBe('day');
    expect(heading()).toBe('November 2027');
    expect(focusedDay()).toBe('2027-11-06');
  });
});

describe('Calendar keyboard in the month view', () => {
  /** The month view of 2027: the year view, one year on, Enter. The focus is on 2027-12-01. */
  async function openMonths(): Promise<void> {
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    tabStop()?.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(heading()).toBe('2027');
  }

  /** Each row: keys pressed in the month view of 2027, the heading and the focused month after them. */
  const MONTH_KEYS: readonly PagedKeyRow[] = [
    { name: 'Home (first month of the year)', keys: '{Home}', heading: '2027', expected: '2027-01-01' },
    { name: 'End (last month of the year)', keys: '{End}', heading: '2027', expected: '2027-12-01' },
    { name: 'PageUp (previous year)', keys: '{PageUp}', heading: '2026', expected: '2026-12-01' },
    { name: 'PageDown (next year)', keys: '{PageDown}', heading: '2028', expected: '2028-12-01' },
    {
      name: 'Shift+PageUp (ten years back)',
      keys: '{Shift>}{PageUp}{/Shift}',
      heading: '2017',
      expected: '2017-12-01',
    },
    {
      name: 'Shift+PageDown (ten years on)',
      keys: '{Shift>}{PageDown}{/Shift}',
      heading: '2037',
      expected: '2037-12-01',
    },
  ];

  it.each(MONTH_KEYS)('$name moves the focus to the new month', async (row) => {
    mountView(() => example());
    await openMonths();
    await userEvent.keyboard(row.keys);
    expect(heading()).toBe(row.heading);
    expect(focusedDay()).toBe(row.expected);
    expect(tabStop()).toBe(document.activeElement);
  });
});

describe('Calendar keyboard in the year view, by ten pages', () => {
  /** Each row: keys pressed in the year view of 2016 to 2039, the heading and the focused year after them. */
  const YEAR_KEYS: readonly PagedKeyRow[] = [
    {
      name: 'Shift+PageDown (ten pages on)',
      keys: '{Shift>}{PageDown}{/Shift}',
      heading: '2256 – 2279',
      expected: '2266-01-01',
    },
    {
      name: 'Shift+PageUp (ten pages back)',
      keys: '{Shift>}{PageUp}{/Shift}',
      heading: '1776 – 1799',
      expected: '1786-01-01',
    },
  ];

  it.each(YEAR_KEYS)('$name moves the focus to the new year', async (row) => {
    mountView(() => example());
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    tabStop()?.focus();
    await userEvent.keyboard(row.keys);
    expect(heading()).toBe(row.heading);
    expect(focusedDay()).toBe(row.expected);
    expect(tabStop()).toBe(document.activeElement);
  });
});

describe('Calendar keyboard, Tab order', () => {
  it('goes through the previous button, the view trigger, the next button and the one cell stop', async () => {
    mountView(() => example());
    prev().focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /choose month and year/ }));
    await userEvent.tab();
    expect(document.activeElement).toBe(next());
    await userEvent.tab();
    expect(document.activeElement).toBe(tabStop());
    expect(document.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(1);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(next());
    await userEvent.tab({ shift: true });
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(prev());
  });
});

describe('Calendar focus after a change', () => {
  it('keeps the focus on the page buttons and the view button', async () => {
    mountView(() => example());
    prev().focus();
    await userEvent.keyboard('{Enter}');
    expect(heading()).toBe('November 2026');
    expect(document.activeElement).toBe(prev());
    next().focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(next());
    screen.getByRole('button', { name: /choose month and year/ }).focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^2016 – 2039, / }));
  });

  it('moves no focus when it is outside the calendar', async () => {
    const focused = ref(new Date(2026, 11, 6));
    mountView(() => [h('button', { type: 'button' }, 'Outside'), example({ focusedValue: focused.value })]);
    screen.getByRole('button', { name: 'Outside' }).focus();
    focused.value = new Date(2027, 2, 6);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(heading()).toBe('March 2027');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Outside' }));
  });

  it('moves the focus to the cell when the parent sets the focused date while a cell has it', async () => {
    const focused = ref(new Date(2026, 11, 6));
    mountView(() => example({ focusedValue: focused.value }));
    day('2026-12-06').focus();
    focused.value = new Date(2027, 2, 6);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(focusedDay()).toBe('2027-03-06');
  });

  it('focuses the focused date on mount with initialFocus, and not without it', () => {
    // The app mounts straight into an attached element; the test library moves its container after mounting.
    const host = document.body.appendChild(document.createElement('div'));
    const plain = createApp(view(() => example()));
    plain.mount(host);
    expect(document.activeElement).toBe(document.body);
    plain.unmount();
    const focused = createApp(view(() => example({ initialFocus: true })));
    focused.mount(host);
    expect(focusedDay()).toBe('2026-12-06');
    focused.unmount();
    host.remove();
  });
});

describe('Calendar focus in a browser that sends focusout for a removed element', () => {
  // Chromium sends `focusout` while it removes the focused element; jsdom, Firefox and WebKit send nothing.
  beforeEach(() => {
    const removeChild = Reflect.get(Node.prototype, 'removeChild') as (this: Node, child: Node) => Node;
    vi.spyOn(Node.prototype, 'removeChild').mockImplementation(function <T extends Node>(this: Node, child: T): T {
      const active = document.activeElement;
      if (active !== document.body && child.contains(active)) {
        active?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      }
      return removeChild.call(this, child) as T;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Each row: a key pressed on 2026-12-26, whose week is not in the month the key moves to. */
  const REMOVED_WEEK_KEYS: readonly KeyRow[] = [
    { name: 'ArrowDown', keys: '{ArrowDown}', expected: '2027-01-02' },
    { name: 'PageDown', keys: '{PageDown}', expected: '2027-01-26' },
    { name: 'PageUp', keys: '{PageUp}', expected: '2026-11-26' },
  ];

  it.each(REMOVED_WEEK_KEYS)('$name keeps the focus on the new day in another month', async (row) => {
    mountView(() => example({ defaultFocusedValue: new Date(2026, 11, 26) }));
    day('2026-12-26').focus();
    await userEvent.keyboard(row.keys);
    expect(focusedDay()).toBe(row.expected);
    expect(tabStop()).toBe(document.activeElement);
  });

  it('keeps the focus on the cell when the parent moves the focused date to another month', async () => {
    const focused = ref(new Date(2026, 11, 26));
    mountView(() => example({ focusedValue: focused.value }));
    day('2026-12-26').focus();
    focused.value = new Date(2027, 2, 6);
    await nextTick();
    expect(focusedDay()).toBe('2027-03-06');
  });

  it('takes no focus back when the user left the cell before the parent moves the focused date', async () => {
    const focused = ref(new Date(2026, 11, 26));
    mountView(() => example({ focusedValue: focused.value }));
    day('2026-12-26').focus();
    day('2026-12-26').blur();
    focused.value = new Date(2027, 2, 6);
    await nextTick();
    expect(heading()).toBe('March 2027');
    expect(document.activeElement).toBe(document.body);
  });
});
