// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CalendarRootProps } from '../index';
import { Example, RangeExample, day, heading, next, tabStop } from './fixtures';

afterEach(cleanup);

/** Renders a calendar that writes the name of each event it reports into the returned list. */
function renderWithLog(props: CalendarRootProps = {}): string[] {
  const log: string[] = [];
  render(
    <Example
      onFocusedValueChange={() => log.push('focused date')}
      onViewChange={() => log.push('view')}
      onValueChange={() => log.push('value')}
      {...props}
    />,
  );
  return log;
}

describe('Calendar order of events', () => {
  it('a click on another day reports focused date, then value', async () => {
    const log = renderWithLog();
    await userEvent.click(day('2026-12-10'));
    expect(log).toEqual(['focused date', 'value']);
  });

  it('a pick of a month in the month view reports focused date, then view', async () => {
    const log = renderWithLog({ defaultView: 'month' });
    await userEvent.click(day('2026-03-01'));
    expect(log).toEqual(['focused date', 'view']);
  });

  it('opening the already focused month reports no focused date', async () => {
    const log = renderWithLog({ defaultView: 'month' });
    await userEvent.click(day('2026-12-01'));
    expect(log).toEqual(['view']);
  });

  it('paging against max where the date does not move reports no focused date', async () => {
    const log = renderWithLog({ max: '2026-12-06' });
    day('2026-12-06').focus();
    await userEvent.keyboard('{PageDown}');
    await userEvent.click(next());
    expect(heading()).toBe('December 2026');
    expect(tabStop()?.getAttribute('data-value')).toBe('2026-12-06');
    expect(log).toEqual([]);
  });

  it('with minView="month" one pick reports in the order focused date, value, and no view', async () => {
    const log = renderWithLog({ minView: 'month' });
    await userEvent.click(day('2026-03-01'));
    expect(log).toEqual(['focused date', 'value']);
  });
});

describe('Calendar onValueChange', () => {
  it('Enter on the focused day reports the event behind it', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    day('2026-12-06').focus();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toEqual({
      value: onValueChange.mock.calls[0]?.[0] as Date,
      reason: 'select',
      event: expect.any(Event) as Event,
    });
  });

  it('paging, moving the focus and changing the view report nothing', async () => {
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await userEvent.click(next());
    day('2027-01-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('writing the value of a range reports nothing', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<RangeExample value={null} onValueChange={onValueChange} />);
    const range = { start: new Date(2026, 11, 8), end: new Date(2026, 11, 10) };
    rerender(<RangeExample value={range} onValueChange={onValueChange} />);
    expect(day('2026-12-09').hasAttribute('data-selected')).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
