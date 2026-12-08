// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example, RangeExample, day, heading, next, selectedDays, tabStop } from './fixtures';

afterEach(cleanup);

const range = { start: new Date(2026, 11, 8), end: new Date(2026, 11, 10) };

describe('Calendar disabled and read-only', () => {
  it('disabled: native disabled buttons, no tab stop, aria-disabled cells, the value stays marked', async () => {
    const onValueChange = vi.fn();
    render(<Example disabled value={new Date(2026, 11, 3)} onValueChange={onValueChange} />);
    const root = document.querySelector('.cck-calendar');
    expect(root?.hasAttribute('data-disabled')).toBe(true);
    expect(document.querySelector('table')?.getAttribute('aria-disabled')).toBe('true');
    for (const button of document.querySelectorAll('.cck-calendar__header button')) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
      expect(button.hasAttribute('data-disabled')).toBe(true);
    }
    expect(tabStop()).toBeNull();
    expect(day('2026-12-10').getAttribute('aria-disabled')).toBe('true');
    expect(day('2026-12-10').hasAttribute('data-disabled')).toBe(true);
    expect(day('2026-12-03').closest('td')?.getAttribute('aria-selected')).toBe('true');
    await userEvent.click(day('2026-12-10'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selectedDays()).toEqual(['2026-12-03']);
  });

  it('read-only: one tab stop, paging works, nothing can be picked, the value stays marked', async () => {
    const onValueChange = vi.fn();
    render(<Example readOnly value={new Date(2026, 11, 3)} onValueChange={onValueChange} />);
    expect(document.querySelector('.cck-calendar')?.hasAttribute('data-readonly')).toBe(true);
    expect(document.querySelector('table')?.getAttribute('aria-readonly')).toBe('true');
    expect(tabStop()).not.toBeNull();
    await userEvent.click(day('2026-12-10'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(selectedDays()).toEqual(['2026-12-03']);
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
  });

  it('keeps aria-selected on every cell of a range when disabled or read-only', () => {
    for (const state of [{ disabled: true }, { readOnly: true }]) {
      const { unmount } = render(<RangeExample value={range} {...state} />);
      expect(selectedDays()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
      expect(day('2026-12-09').closest('td')?.getAttribute('aria-selected')).toBe('true');
      expect(day('2026-12-11').closest('td')?.getAttribute('aria-selected')).toBe('false');
      expect(document.querySelector('table')?.getAttribute('aria-multiselectable')).toBe('true');
      unmount();
    }
  });
});
