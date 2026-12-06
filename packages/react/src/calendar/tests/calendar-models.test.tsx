// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../index';
import { Example, day, heading, next, selectedDays, tabStop } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Calendar value', () => {
  it('starts on a string default value and keeps its own value', async () => {
    render(<Example defaultValue="2026-12-09" />);
    expect(selectedDays()).toEqual(['2026-12-09']);
    await userEvent.click(day('2026-12-12'));
    expect(selectedDays()).toEqual(['2026-12-12']);
  });

  it('starts on the value, else the start date', () => {
    render(<Calendar.Root aria-label="Date" defaultValue="2027-03-09" defaultFocusedValue="2026-12-20" />);
    expect(heading()).toBe('March 2027');
    expect(tabStop()?.getAttribute('data-value')).toBe('2027-03-09');
  });

  it('is controlled by `value`: the callback fires, a parent that refuses keeps the old day', async () => {
    const onValueChange = vi.fn();
    render(<Example value={new Date(2026, 11, 3)} onValueChange={onValueChange} />);
    await userEvent.click(day('2026-12-10'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(selectedDays()).toEqual(['2026-12-03']);
  });

  it('shows no selection for a null value', () => {
    render(<Example value={null} />);
    expect(selectedDays()).toEqual([]);
  });

  it('never reports a change the parent made', () => {
    const onValueChange = vi.fn();
    const onFocusedValueChange = vi.fn();
    const onViewChange = vi.fn();
    const { rerender } = render(
      <Example
        value={new Date(2026, 11, 3)}
        focusedValue={new Date(2026, 11, 6)}
        view="day"
        onValueChange={onValueChange}
        onFocusedValueChange={onFocusedValueChange}
        onViewChange={onViewChange}
      />,
    );
    rerender(
      <Example
        value={new Date(2026, 11, 4)}
        focusedValue={new Date(2027, 1, 6)}
        view="month"
        onValueChange={onValueChange}
        onFocusedValueChange={onFocusedValueChange}
        onViewChange={onViewChange}
      />,
    );
    expect(heading()).toBe('2027');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onFocusedValueChange).not.toHaveBeenCalled();
    expect(onViewChange).not.toHaveBeenCalled();
  });
});

describe('Calendar focused date and view', () => {
  it('reports the focused date after a page click and lets the parent follow it', async () => {
    function Following(): ReactElement {
      const [focused, setFocused] = useState(new Date(2026, 11, 6));
      return (
        <>
          <output data-testid="month">{focused.getMonth() + 1}</output>
          <Example
            focusedValue={focused}
            onFocusedValueChange={(date) => {
              setFocused(date);
            }}
          />
        </>
      );
    }
    const { getByTestId } = render(<Following />);
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
    expect(getByTestId('month').textContent).toBe('1');
  });

  it('reports the view the user chose and starts on defaultView', async () => {
    const onViewChange = vi.fn();
    render(<Example defaultView="year" onViewChange={onViewChange} />);
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('year');
    await userEvent.click(day('2026-01-01'));
    expect(onViewChange).toHaveBeenCalledTimes(1);
    expect(onViewChange.mock.calls[0]?.[0]).toBe('month');
    expect(onViewChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'select' });
  });

  it('keeps a controlled view until the parent changes it', async () => {
    const onViewChange = vi.fn();
    render(<Example view="day" onViewChange={onViewChange} />);
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    expect(onViewChange).toHaveBeenCalledWith('year', expect.anything());
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('day');
  });
});
