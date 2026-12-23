// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import type { DateRange } from '../index';
import { day, focusedDay, query, rangeExample, selectedDays } from './fixtures';

afterEach(cleanup);

const marks = (iso: string): string[] =>
  ['data-selected', 'data-range-start', 'data-range-end', 'data-disabled'].filter((name) =>
    day(iso).hasAttribute(name),
  );

describe('data-range on the Range calendar root', () => {
  const rootOf = (): HTMLElement => query('.cck-calendar');

  it.each(['day', 'month', 'year'] as const)('is there in the %s view, also disabled and read-only', (view) => {
    mountView(() => rangeExample({ defaultView: view, disabled: true, readonly: true }));
    expect(rootOf().getAttribute('data-range')).toBe('');
    expect(rootOf().getAttribute('data-view')).toBe(view);
  });

  it('keeps the range grid multiselectable', () => {
    mountView(() => rangeExample());
    expect(rootOf().getAttribute('data-range')).toBe('');
    expect(query('table').getAttribute('aria-multiselectable')).toBe('true');
  });
});

describe('Range calendar with the pointer', () => {
  it('shows the range from the first pick to the day under the pointer, then emits it once', async () => {
    const onUpdate = vi.fn();
    mountView(() => rangeExample({ 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(day('2026-12-08'));
    expect(onUpdate).not.toHaveBeenCalled();
    await userEvent.hover(day('2026-12-10'));
    expect(selectedDays()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    expect(marks('2026-12-08')).toEqual(['data-selected', 'data-range-start']);
    expect(marks('2026-12-09')).toEqual(['data-selected']);
    expect(marks('2026-12-10')).toEqual(['data-selected', 'data-range-end']);
    await userEvent.click(day('2026-12-10'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    const range = onUpdate.mock.calls[0]?.[0] as DateRange;
    expect([range.start.getDate(), range.end.getDate()]).toEqual([8, 10]);
    expect(selectedDays()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    expect(day('2026-12-09').closest('td')?.getAttribute('aria-selected')).toBe('true');
  });

  it('orders the two days, and the same day twice gives a one-day range', async () => {
    const onUpdate = vi.fn();
    mountView(() => rangeExample({ 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(day('2026-12-12'));
    await userEvent.click(day('2026-12-09'));
    const range = onUpdate.mock.calls[0]?.[0] as DateRange;
    expect([range.start.getDate(), range.end.getDate()]).toEqual([9, 12]);
    await userEvent.click(day('2026-12-15'));
    await userEvent.click(day('2026-12-15'));
    const one = onUpdate.mock.calls[1]?.[0] as DateRange;
    expect([one.start.getDate(), one.end.getDate()]).toEqual([15, 15]);
    expect(selectedDays()).toEqual(['2026-12-15']);
    expect(marks('2026-12-15')).toEqual(['data-selected', 'data-range-start', 'data-range-end']);
  });

  it('keeps the time of the old range ends', async () => {
    const onUpdate = vi.fn();
    const value = { start: new Date(2026, 11, 1, 9, 15), end: new Date(2026, 11, 2, 18, 45) };
    mountView(() => rangeExample({ defaultValue: value, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(day('2026-12-08'));
    await userEvent.click(day('2026-12-10'));
    const range = onUpdate.mock.calls[0]?.[0] as DateRange;
    expect([range.start.getHours(), range.start.getMinutes()]).toEqual([9, 15]);
    expect([range.end.getHours(), range.end.getMinutes()]).toEqual([18, 45]);
  });

  it('drops the first pick with Escape and shows the value again', async () => {
    mountView(() => rangeExample({ defaultValue: { start: new Date(2026, 11, 2), end: new Date(2026, 11, 3) } }));
    await userEvent.click(day('2026-12-08'));
    await userEvent.hover(day('2026-12-10'));
    expect(selectedDays()).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    await userEvent.keyboard('{Escape}');
    expect(selectedDays()).toEqual(['2026-12-02', '2026-12-03']);
  });

  it('does not consume Escape without a first pick', async () => {
    const onKeydown = vi.fn((event: KeyboardEvent) => event.defaultPrevented);
    mountView(() => rangeExample({ onKeydown }));
    day('2026-12-06').focus();
    await userEvent.keyboard('{Escape}');
    expect(onKeydown).toHaveBeenCalled();
    expect(onKeydown.mock.results[0]?.value).toBe(false);
  });
});

describe('Range calendar with the keyboard and blocked days', () => {
  it('previews the range on the focus and ends it with Enter', async () => {
    const onUpdate = vi.fn();
    mountView(() => rangeExample({ 'onUpdate:modelValue': onUpdate }));
    day('2026-12-06').focus();
    await userEvent.keyboard('{Enter}{ArrowRight}{ArrowRight}');
    expect(selectedDays()).toEqual(['2026-12-06', '2026-12-07', '2026-12-08']);
    await userEvent.keyboard('{Enter}');
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('refuses the days beyond a blocked day, but the arrow keys still land on them', async () => {
    mountView(() => rangeExample({ isDateUnavailable: (date: Date) => date.getDate() === 10 }));
    await userEvent.click(day('2026-12-08'));
    expect(day('2026-12-09').hasAttribute('data-disabled')).toBe(false);
    expect(day('2026-12-10').hasAttribute('data-unavailable')).toBe(true);
    expect(day('2026-12-12').hasAttribute('data-disabled')).toBe(true);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(focusedDay()).toBe('2026-12-10');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(focusedDay()).toBe('2026-12-12');
  });

  it('allows a blocked day inside the range with allowNonContiguousRanges', async () => {
    const onUpdate = vi.fn();
    mountView(() =>
      rangeExample({
        isDateUnavailable: (date: Date) => date.getDate() === 10,
        allowNonContiguousRanges: true,
        'onUpdate:modelValue': onUpdate,
      }),
    );
    await userEvent.click(day('2026-12-08'));
    expect(day('2026-12-12').hasAttribute('data-disabled')).toBe(false);
    await userEvent.click(day('2026-12-12'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('describes the two ends with the start and end texts', () => {
    mountView(() => rangeExample({ defaultValue: { start: new Date(2026, 11, 8), end: new Date(2026, 11, 10) } }));
    const start = document.getElementById(day('2026-12-08').getAttribute('aria-describedby') ?? '');
    const end = document.getElementById(day('2026-12-10').getAttribute('aria-describedby') ?? '');
    expect(start?.textContent).toBe('Start date');
    expect(end?.textContent).toBe('End date');
    expect(day('2026-12-09').getAttribute('aria-describedby')).toBeNull();
  });
});
