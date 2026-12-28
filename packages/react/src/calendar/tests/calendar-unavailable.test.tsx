// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { day, Example, RangeExample, tabStop } from './fixtures';

afterEach(cleanup);

const isEighth = (date: Date): boolean => date.getDate() === 8;
/** The blocked days of the month. */
const blocked = (): (string | null)[] =>
  [...document.querySelectorAll('[data-unavailable]:not([data-outside-month])')].map((element) =>
    element.getAttribute('data-value'),
  );

describe('Calendar isDateUnavailable', () => {
  it('a day for which it returns true has data-unavailable, cannot be picked and keeps its focus stop', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example isDateUnavailable={isEighth} onValueChange={onValueChange} />);
    expect(blocked()).toEqual(['2026-12-08']);
    day('2026-12-06').focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(day('2026-12-08'));
    expect(tabStop()).toBe(day('2026-12-08'));
    await user.keyboard('{Enter}');
    await user.click(day('2026-12-08'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('without the function no day is blocked', () => {
    render(<Example />);
    expect(document.querySelectorAll('[data-unavailable]')).toHaveLength(0);
  });

  it.each([
    { name: 'a range cannot go over a blocked day', allowed: false, count: 0 },
    { name: 'a range can go over a blocked day with allowNonContiguousRanges', allowed: true, count: 1 },
  ])('$name', async ({ allowed, count }) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RangeExample isDateUnavailable={isEighth} allowNonContiguousRanges={allowed} onValueChange={onValueChange} />,
    );
    await user.click(day('2026-12-06'));
    await user.click(day('2026-12-10'));
    expect(onValueChange).toHaveBeenCalledTimes(count);
  });

  it('the day config unavailable and the function add up', () => {
    render(
      <Example
        isDateUnavailable={isEighth}
        dayConfig={({ iso }) => (iso === '2026-12-09' ? { unavailable: true } : undefined)}
      />,
    );
    expect(blocked()).toEqual(['2026-12-08', '2026-12-09']);
  });
});
