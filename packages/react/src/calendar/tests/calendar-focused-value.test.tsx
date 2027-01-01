// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar, RangeCalendar, type CalendarRootBaseProps } from '../index';
import { Example, day, heading, query, tabStop } from './fixtures';

afterEach(cleanup);

/** The two roots without a start date, so a test decides what they start on. */
const roots = [
  { name: 'Calendar', make: (props: CalendarRootBaseProps): ReactElement => <Calendar.Root {...props} /> },
  { name: 'Range calendar', make: (props: CalendarRootBaseProps): ReactElement => <RangeCalendar.Root {...props} /> },
];

const focusStop = (): string | null => tabStop()?.getAttribute('data-value') ?? null;
const shownView = (): string | null => query('.cck-calendar').getAttribute('data-view');

describe.each(roots)('$name focusedValue and defaultFocusedValue', ({ make }) => {
  it('opens on the month of defaultFocusedValue when there is no value', () => {
    render(make({ defaultFocusedValue: new Date(2027, 2, 9) }));
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
  });

  it('takes an ISO string for defaultFocusedValue', () => {
    render(make({ defaultFocusedValue: '2027-03-09' }));
    expect(focusStop()).toBe('2027-03-09');
  });

  it('a bound focusedValue moves the calendar and reports nothing', () => {
    const onFocusedValueChange = vi.fn();
    const { rerender } = render(make({ focusedValue: new Date(2026, 11, 6), onFocusedValueChange }));
    expect(focusStop()).toBe('2026-12-06');
    rerender(make({ focusedValue: new Date(2027, 2, 9), onFocusedValueChange }));
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
    expect(onFocusedValueChange).not.toHaveBeenCalled();
  });

  it('defaultView="year" shows the years and the user can go down to the days', async () => {
    render(make({ defaultFocusedValue: '2026-12-06', defaultView: 'year' }));
    expect(shownView()).toBe('year');
    await userEvent.click(day('2027-01-01'));
    expect(shownView()).toBe('month');
    await userEvent.click(day('2027-03-01'));
    expect(shownView()).toBe('day');
    expect(heading()).toBe('March 2027');
  });

  it('a bound view wins over defaultView, and a change of the user shows at once', async () => {
    const { rerender } = render(make({ view: 'month', defaultView: 'year' }));
    expect(shownView()).toBe('month');
    rerender(make({ view: 'day', defaultView: 'year' }));
    expect(shownView()).toBe('day');
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    expect(shownView()).toBe('year');
  });
});

describe('Calendar value and defaultFocusedValue', () => {
  it('the value wins over defaultFocusedValue', () => {
    render(<Example defaultValue="2027-03-09" defaultFocusedValue="2026-12-20" />);
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
  });

  it('the start of a range wins over defaultFocusedValue', () => {
    render(
      <RangeCalendar.Root defaultValue={{ start: '2027-03-09', end: '2027-04-02' }} defaultFocusedValue="2026-12-20" />,
    );
    expect(focusStop()).toBe('2027-03-09');
  });
});
