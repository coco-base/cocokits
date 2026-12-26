// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example, day, heading, next, prev, tabStop } from './fixtures';

afterEach(cleanup);

/** Each row: keys pressed on the day button 2026-12-06, and the day that then holds the focus. */
const DAY_KEYS = [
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
    render(<Example />);
    day('2026-12-06').focus();
    await userEvent.keyboard(keys);
    expect(document.activeElement?.getAttribute('data-value')).toBe(expected);
    expect(tabStop()).toBe(document.activeElement);
  });

  it('pages the months when the focus leaves them and keeps the focus on the cell', async () => {
    render(<Example />);
    await userEvent.click(day('2026-12-31'));
    await userEvent.keyboard('{ArrowRight}');
    expect(heading()).toBe('January 2027');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-01-01');
  });

  it('clamps the day to the length of the month on Page Down', async () => {
    render(<Example defaultFocusedValue={new Date(2027, 0, 31)} />);
    day('2027-01-31').focus();
    await userEvent.keyboard('{PageDown}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-02-28');
  });

  it('stops at min and max', async () => {
    render(<Example min="2026-12-05" max="2026-12-07" />);
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-07');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-05');
  });

  it('picks the focused day with Enter and with Space', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(day('2026-12-07').hasAttribute('data-selected')).toBe(true);
    await userEvent.keyboard('{ArrowRight} ');
    expect(day('2026-12-08').hasAttribute('data-selected')).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });
});

describe('Calendar keyboard in the year and month views', () => {
  async function openYears(): Promise<void> {
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
  }

  it('moves by cell and by row, and pages by 24 years', async () => {
    render(<Example />);
    await openYears();
    expect(tabStop()?.getAttribute('data-value')).toBe('2026-01-01');
    tabStop()?.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-01-01');
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2031-01-01');
    await userEvent.keyboard('{Home}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2016-01-01');
    await userEvent.keyboard('{End}');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2039-01-01');
    await userEvent.keyboard('{PageDown}');
    expect(heading()).toBe('2040 – 2063');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2063-01-01');
  });

  it('opens the month view of a year with Enter, and the day view of a month, keeping the focus on a cell', async () => {
    render(<Example />);
    await openYears();
    tabStop()?.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('month');
    expect(heading()).toBe('2027');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-12-01');
    await userEvent.keyboard('{ArrowLeft}{Enter}');
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('day');
    expect(heading()).toBe('November 2027');
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-11-06');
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
  const MONTH_KEYS = [
    { name: 'Home (first month of the year)', keys: '{Home}', expectedHeading: '2027', expected: '2027-01-01' },
    { name: 'End (last month of the year)', keys: '{End}', expectedHeading: '2027', expected: '2027-12-01' },
    { name: 'PageUp (previous year)', keys: '{PageUp}', expectedHeading: '2026', expected: '2026-12-01' },
    { name: 'PageDown (next year)', keys: '{PageDown}', expectedHeading: '2028', expected: '2028-12-01' },
    {
      name: 'Shift+PageUp (ten years back)',
      keys: '{Shift>}{PageUp}{/Shift}',
      expectedHeading: '2017',
      expected: '2017-12-01',
    },
    {
      name: 'Shift+PageDown (ten years on)',
      keys: '{Shift>}{PageDown}{/Shift}',
      expectedHeading: '2037',
      expected: '2037-12-01',
    },
  ];

  it.each(MONTH_KEYS)('$name moves the focus to the new month', async ({ keys, expectedHeading, expected }) => {
    render(<Example />);
    await openMonths();
    await userEvent.keyboard(keys);
    expect(heading()).toBe(expectedHeading);
    expect(document.activeElement?.getAttribute('data-value')).toBe(expected);
    expect(tabStop()).toBe(document.activeElement);
  });
});

describe('Calendar keyboard in the year view, by ten pages', () => {
  /** Each row: keys pressed in the year view of 2016 to 2039, the heading and the focused year after them. */
  const YEAR_KEYS = [
    {
      name: 'Shift+PageDown (ten pages on)',
      keys: '{Shift>}{PageDown}{/Shift}',
      expectedHeading: '2256 – 2279',
      expected: '2266-01-01',
    },
    {
      name: 'Shift+PageUp (ten pages back)',
      keys: '{Shift>}{PageUp}{/Shift}',
      expectedHeading: '1776 – 1799',
      expected: '1786-01-01',
    },
  ];

  it.each(YEAR_KEYS)('$name moves the focus to the new year', async ({ keys, expectedHeading, expected }) => {
    render(<Example />);
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    tabStop()?.focus();
    await userEvent.keyboard(keys);
    expect(heading()).toBe(expectedHeading);
    expect(document.activeElement?.getAttribute('data-value')).toBe(expected);
    expect(tabStop()).toBe(document.activeElement);
  });
});

describe('Calendar keyboard, Tab order', () => {
  it('goes through the previous button, the view trigger, the next button and the one cell stop', async () => {
    render(<Example />);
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
    render(<Example />);
    prev().focus();
    await userEvent.keyboard('{Enter}');
    expect(heading()).toBe('November 2026');
    expect(document.activeElement).toBe(prev());
    next().focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(next());
    const view = screen.getByRole('button', { name: /choose month and year/ });
    view.focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^2016 – 2039, / }));
  });

  it('moves no focus when it is outside the calendar', () => {
    const { rerender } = render(
      <>
        <button type="button">Outside</button>
        <Example focusedValue={new Date(2026, 11, 6)} />
      </>,
    );
    screen.getByRole('button', { name: 'Outside' }).focus();
    rerender(
      <>
        <button type="button">Outside</button>
        <Example focusedValue={new Date(2027, 2, 6)} />
      </>,
    );
    expect(heading()).toBe('March 2027');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Outside' }));
  });

  it('moves the focus to the cell when the parent sets the focused date while a cell has it', () => {
    const { rerender } = render(<Example focusedValue={new Date(2026, 11, 6)} />);
    day('2026-12-06').focus();
    rerender(<Example focusedValue={new Date(2027, 2, 6)} />);
    expect(document.activeElement?.getAttribute('data-value')).toBe('2027-03-06');
  });

  it('focuses the focused date on mount with autoFocus, and not without it', () => {
    const { unmount } = render(<Example />);
    expect(document.activeElement).toBe(document.body);
    unmount();
    render(<Example autoFocus />);
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-06');
  });
});
