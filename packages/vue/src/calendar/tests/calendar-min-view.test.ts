// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import type { CalendarRootProps, RangeCalendarRootProps } from '../index';
import { day, example, query, rangeExample, viewTrigger } from './fixtures';

afterEach(cleanup);

const rootView = (): string | null => query('.cck-calendar').getAttribute('data-view');

describe('Calendar minView', () => {
  it('shows the month view and never the day view when minView is month', () => {
    mountView(() => example({ minView: 'month' }));
    expect(rootView()).toBe('month');
    expect(document.querySelector('thead')).toBeNull();
    expect(query('.cck-calendar').hasAttribute('minview')).toBe(false);
  });

  it('a click on a month sets the first day of it, keeps the view and the time', async () => {
    const onUpdate = vi.fn();
    mountView(() =>
      example({
        minView: 'month',
        defaultValue: new Date(2026, 5, 20, 13, 45),
        'onUpdate:modelValue': onUpdate,
      }),
    );
    await userEvent.click(day('2026-12-01'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]?.[0]).toEqual(new Date(2026, 11, 1, 13, 45));
    expect(rootView()).toBe('month');
  });

  it('keeps the focus on the clicked month cell', async () => {
    mountView(() => example({ minView: 'month' }));
    await userEvent.click(day('2026-12-01'));
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-12-01');
  });

  it('with minView year a click sets January first, the view trigger does nothing, one value is emitted', async () => {
    const onUpdate = vi.fn();
    mountView(() => example({ minView: 'year', 'onUpdate:modelValue': onUpdate }));
    const trigger = viewTrigger();
    expect(rootView()).toBe('year');
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(trigger);
    expect(rootView()).toBe('year');
    await userEvent.click(day('2024-01-01'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]?.[0]).toEqual(new Date(2024, 0, 1));
    expect(document.activeElement?.getAttribute('data-value')).toBe('2024-01-01');
    expect(rootView()).toBe('year');
  });

  it.each([
    { name: 'Enter', key: '{Enter}' },
    { name: 'Space', key: ' ' },
  ])('$name on a month sets the value and keeps the view', async ({ key }) => {
    const onUpdate = vi.fn();
    mountView(() => example({ minView: 'month', 'onUpdate:modelValue': onUpdate }));
    day('2026-12-01').focus();
    await userEvent.keyboard(`{ArrowLeft}${key}`);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]?.[0]).toEqual(new Date(2026, 10, 1));
    expect(rootView()).toBe('month');
    expect(query('[data-selected]').getAttribute('data-value')).toBe('2026-11-01');
  });

  it.each([
    { name: 'Enter', key: '{Enter}' },
    { name: 'Space', key: ' ' },
  ])('$name on a year sets the value and keeps the view', async ({ key }) => {
    const onUpdate = vi.fn();
    mountView(() => example({ minView: 'year', 'onUpdate:modelValue': onUpdate }));
    day('2026-01-01').focus();
    await userEvent.keyboard(`{ArrowRight}${key}`);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]?.[0]).toEqual(new Date(2027, 0, 1));
    expect(rootView()).toBe('year');
    expect(query('[data-selected]').getAttribute('data-value')).toBe('2027-01-01');
  });

  it('a view smaller than minView is shown as minView and not emitted', () => {
    const onView = vi.fn();
    mountView(() => example({ view: 'day', minView: 'month', 'onUpdate:view': onView }));
    expect(rootView()).toBe('month');
    expect(onView).not.toHaveBeenCalled();
  });

  it('keeps the day view by default', () => {
    mountView(() => example());
    expect(rootView()).toBe('day');
    expect(document.querySelectorAll('thead th')).toHaveLength(7);
  });

  it('the range calendar keeps the day view and has no minView type', () => {
    mountView(() => rangeExample());
    expect(rootView()).toBe('day');
    expectTypeOf<CalendarRootProps>().toHaveProperty('minView');
    expectTypeOf<'minView' extends keyof RangeCalendarRootProps ? true : false>().toEqualTypeOf<false>();
  });
});
