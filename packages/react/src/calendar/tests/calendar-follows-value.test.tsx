// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../index';
import { Example, RangeExample, START, day, heading, next, tabStop } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const MARCH = new Date(2027, 2, 9);
const focusStop = (): string | null => tabStop()?.getAttribute('data-value') ?? null;

describe('Calendar focused date before the user moves it', () => {
  it('a value written after mount shows its month, and its day has the tab stop', () => {
    const { rerender } = render(<Example value={null} />);
    expect(focusStop()).toBe('2026-12-06');
    rerender(<Example value={MARCH} />);
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
  });

  it('a range written after mount shows the month of its start', () => {
    const { rerender } = render(<RangeExample value={null} />);
    rerender(<RangeExample value={{ start: MARCH, end: new Date(2027, 3, 2) }} />);
    expect(heading()).toBe('March 2027');
    expect(focusStop()).toBe('2027-03-09');
  });

  it('a pick of the already focused day does not count as a move', async () => {
    const { rerender } = render(<Example value={null} />);
    await userEvent.click(day('2026-12-06'));
    rerender(<Example value={START} />);
    rerender(<Example value={MARCH} />);
    expect(focusStop()).toBe('2027-03-09');
  });

  it('following the value reports no focused date', () => {
    const onFocusedValueChange = vi.fn();
    const { rerender } = render(<Example value={null} onFocusedValueChange={onFocusedValueChange} />);
    rerender(<Example value={MARCH} onFocusedValueChange={onFocusedValueChange} />);
    expect(focusStop()).toBe('2027-03-09');
    expect(onFocusedValueChange).not.toHaveBeenCalled();
  });

  it('the value cleared to null goes back to defaultFocusedValue, else today', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 20));
    const { rerender, unmount } = render(<Example value={MARCH} />);
    expect(focusStop()).toBe('2027-03-09');
    rerender(<Example value={null} />);
    expect(focusStop()).toBe('2026-12-06');
    unmount();
    const other = render(<Calendar.Root aria-label="Date" value={MARCH} />);
    other.rerender(<Calendar.Root aria-label="Date" value={null} />);
    expect(focusStop()).toBe('2026-10-20');
  });

  it('reads defaultFocusedValue, min and max live', () => {
    const { rerender } = render(<Example />);
    rerender(<Example defaultFocusedValue={MARCH} />);
    expect(focusStop()).toBe('2027-03-09');
    rerender(<Example defaultFocusedValue={MARCH} max="2027-02-20" />);
    expect(focusStop()).toBe('2027-02-20');
    rerender(<Example defaultFocusedValue={MARCH} min="2027-04-05" />);
    expect(focusStop()).toBe('2027-04-05');
  });

  it('a bound focusedValue is not moved by a value', () => {
    const { rerender } = render(<Example focusedValue={START} value={null} />);
    rerender(<Example focusedValue={START} value={MARCH} />);
    expect(focusStop()).toBe('2026-12-06');
  });
});

describe('Calendar focused date after the user moved it', () => {
  it('after ArrowRight, a new value does not move the calendar', async () => {
    const { rerender } = render(<Example value={null} />);
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    rerender(<Example value={MARCH} />);
    expect(heading()).toBe('December 2026');
    expect(focusStop()).toBe('2026-12-07');
  });

  it('after a page button, a new value does not move the calendar', async () => {
    const { rerender } = render(<Example value={null} />);
    await userEvent.click(next());
    rerender(<Example value={MARCH} />);
    expect(heading()).toBe('January 2027');
    expect(focusStop()).toBe('2027-01-06');
  });
});
