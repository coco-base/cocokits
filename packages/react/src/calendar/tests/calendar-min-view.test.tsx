// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { Calendar, type CalendarRootProps, type RangeCalendarRootProps } from '../index';
import { Example, day, query } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rootView = (): string | null => query('.cck-calendar').getAttribute('data-view');

describe('Calendar minView', () => {
  it('shows the month view and never the day view when minView is month', () => {
    render(<Example minView="month" />);
    expect(rootView()).toBe('month');
    expect(document.querySelector('thead')).toBeNull();
    expect(query('.cck-calendar').hasAttribute('minview')).toBe(false);
  });

  it('a click on a month sets the first day of it, keeps the view and the time', async () => {
    const onValueChange = vi.fn();
    render(<Example minView="month" defaultValue={new Date(2026, 5, 20, 13, 45)} onValueChange={onValueChange} />);
    await userEvent.click(day('2026-12-01'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(new Date(2026, 11, 1, 13, 45));
    expect(rootView()).toBe('month');
  });

  it('keeps the focus on the clicked month cell', async () => {
    render(<Example minView="month" />);
    await userEvent.click(day('2026-12-01'));
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-01');
  });

  it('with minView year a click sets January first, the view trigger does nothing and one value is reported', async () => {
    const onValueChange = vi.fn();
    render(<Example minView="year" onValueChange={onValueChange} />);
    const trigger = query('.cck-calendar__view-trigger');
    expect(rootView()).toBe('year');
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(trigger);
    expect(rootView()).toBe('year');
    await userEvent.click(day('2024-01-01'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(new Date(2024, 0, 1));
    expect(document.activeElement?.getAttribute('data-value')).toBe('2024-01-01');
    expect(rootView()).toBe('year');
  });

  it.each([
    { name: 'Enter', key: '{Enter}' },
    { name: 'Space', key: ' ' },
  ])('$name on a month sets the value and keeps the view', async ({ key }) => {
    const onValueChange = vi.fn();
    render(<Example minView="month" onValueChange={onValueChange} />);
    day('2026-12-01').focus();
    await userEvent.keyboard(`{ArrowLeft}${key}`);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(new Date(2026, 10, 1));
    expect(rootView()).toBe('month');
    expect(query('[data-selected]').getAttribute('data-value')).toBe('2026-11-01');
  });

  it.each([
    { name: 'Enter', key: '{Enter}' },
    { name: 'Space', key: ' ' },
  ])('$name on a year sets the value and keeps the view', async ({ key }) => {
    const onValueChange = vi.fn();
    render(<Example minView="year" onValueChange={onValueChange} />);
    day('2026-01-01').focus();
    await userEvent.keyboard(`{ArrowRight}${key}`);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(new Date(2027, 0, 1));
    expect(rootView()).toBe('year');
    expect(query('[data-selected]').getAttribute('data-value')).toBe('2027-01-01');
  });

  it('a controlled view smaller than minView is shown as minView and not reported', () => {
    const onViewChange = vi.fn();
    render(<Example view="day" minView="month" onViewChange={onViewChange} />);
    expect(rootView()).toBe('month');
    expect(onViewChange).not.toHaveBeenCalled();
  });

  it('keeps the day view by default', () => {
    render(<Example />);
    expect(rootView()).toBe('day');
    expect(document.querySelectorAll('thead th')).toHaveLength(7);
  });

  it('works controlled in a parent', async () => {
    function Parent(): ReactElement {
      const [value, setValue] = useState<Date | null>(null);
      return <Example minView="month" value={value} onValueChange={setValue} />;
    }
    render(<Parent />);
    await userEvent.click(day('2026-12-01'));
    expect(query('[data-selected]').getAttribute('data-value')).toBe('2026-12-01');
  });

  it('renders on the server in the minView view', () => {
    const html = renderToString(<Calendar.Root aria-label="Month" defaultFocusedValue="2026-12-06" minView="month" />);
    expect(html).toContain('data-view="month"');
    expect(html).not.toContain('minview');
  });

  it('only the Calendar root has minView, not the range root', () => {
    expectTypeOf<CalendarRootProps>().toHaveProperty('minView');
    expectTypeOf<'minView' extends keyof RangeCalendarRootProps ? true : false>().toEqualTypeOf<false>();
  });
});
