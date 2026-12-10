// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { day, example, heading, next, query, rangeExample, selectedDays, tabStop } from './fixtures';

afterEach(cleanup);

const range = { start: new Date(2026, 11, 8), end: new Date(2026, 11, 10) };

describe('Calendar disabled and read-only', () => {
  it('disabled: native disabled buttons, no tab stop, aria-disabled cells, the value stays marked', async () => {
    const onUpdate = vi.fn();
    mountView(() => example({ disabled: true, modelValue: new Date(2026, 11, 3), 'onUpdate:modelValue': onUpdate }));
    expect(query('.cck-calendar').hasAttribute('data-disabled')).toBe(true);
    expect(query('table').getAttribute('aria-disabled')).toBe('true');
    for (const button of document.querySelectorAll('.cck-calendar__header button')) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
      expect(button.hasAttribute('data-disabled')).toBe(true);
    }
    expect(tabStop()).toBeNull();
    expect(day('2026-12-10').getAttribute('aria-disabled')).toBe('true');
    expect(day('2026-12-10').hasAttribute('data-disabled')).toBe(true);
    expect(day('2026-12-03').closest('td')?.getAttribute('aria-selected')).toBe('true');
    await userEvent.click(day('2026-12-10'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(selectedDays()).toEqual(['2026-12-03']);
  });

  it('read-only: one tab stop, paging works, nothing can be picked, the value stays marked', async () => {
    const onUpdate = vi.fn();
    mountView(() => example({ readonly: true, modelValue: new Date(2026, 11, 3), 'onUpdate:modelValue': onUpdate }));
    expect(query('.cck-calendar').hasAttribute('data-readonly')).toBe(true);
    expect(query('table').getAttribute('aria-readonly')).toBe('true');
    expect(tabStop()).not.toBeNull();
    await userEvent.click(day('2026-12-10'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(selectedDays()).toEqual(['2026-12-03']);
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
  });

  it.each([{ disabled: true }, { readonly: true }])('keeps aria-selected on every cell of a range: %o', (state) => {
    mountView(() => rangeExample({ modelValue: range, ...state }));
    expect(selectedDays()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    expect(day('2026-12-09').closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(day('2026-12-11').closest('td')?.getAttribute('aria-selected')).toBe('false');
    expect(query('table').getAttribute('aria-multiselectable')).toBe('true');
  });
});
