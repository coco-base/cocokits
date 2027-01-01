// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { CalendarRoot } from '../index';
import { day, example, heading, next, query, selectedDays, tabStop } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Calendar value', () => {
  it('starts on a string default value and keeps its own value', async () => {
    mountView(() => example({ defaultValue: '2026-12-09' }));
    expect(selectedDays()).toEqual(['2026-12-09']);
    await userEvent.click(day('2026-12-12'));
    expect(selectedDays()).toEqual(['2026-12-12']);
  });

  it('starts on the value, else the start date', () => {
    mountView(() =>
      h(CalendarRoot, { 'aria-label': 'Date', defaultValue: '2027-03-09', defaultFocusedValue: '2026-12-20' }),
    );
    expect(heading()).toBe('March 2027');
    expect(tabStop()?.getAttribute('data-value')).toBe('2027-03-09');
  });

  it('selects a day at once over a value the parent keeps, and emits it', async () => {
    const onUpdate = vi.fn();
    mountView(() => example({ modelValue: new Date(2026, 11, 3), 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(day('2026-12-10'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(selectedDays()).toEqual(['2026-12-10']);
  });

  it('follows a parent that accepts the update', async () => {
    const date = ref<Date | null>(new Date(2026, 11, 3));
    mountView(() =>
      example({
        modelValue: date.value,
        'onUpdate:modelValue': (next: Date) => {
          date.value = next;
        },
      }),
    );
    await userEvent.click(day('2026-12-10'));
    expect(selectedDays()).toEqual(['2026-12-10']);
    expect(date.value?.getDate()).toBe(10);
  });

  it('treats a bound prop without a listener as the start of local state', async () => {
    mountView(() => example({ modelValue: new Date(2026, 11, 3) }));
    await userEvent.click(day('2026-12-10'));
    expect(selectedDays()).toEqual(['2026-12-10']);
  });

  it('shows no selection for a null value', () => {
    mountView(() => example({ modelValue: null }));
    expect(selectedDays()).toEqual([]);
  });

  it('never emits a change the parent made', async () => {
    const onValue = vi.fn();
    const onFocus = vi.fn();
    const onView = vi.fn();
    const date = ref(new Date(2026, 11, 3));
    const focus = ref(new Date(2026, 11, 6));
    const view = ref<'day' | 'month' | 'year'>('day');
    mountView(() =>
      example({
        modelValue: date.value,
        focusedValue: focus.value,
        view: view.value,
        'onUpdate:modelValue': onValue,
        'onUpdate:focusedValue': onFocus,
        'onUpdate:view': onView,
      }),
    );
    date.value = new Date(2026, 11, 4);
    focus.value = new Date(2027, 1, 6);
    view.value = 'month';
    await nextTick();
    expect(heading()).toBe('2027');
    expect(onValue).not.toHaveBeenCalled();
    expect(onFocus).not.toHaveBeenCalled();
    expect(onView).not.toHaveBeenCalled();
  });
});

describe('Calendar focused date and view', () => {
  it('emits the focused date after a page click and lets the parent follow it', async () => {
    const Following = defineComponent({
      setup() {
        const focused = ref(new Date(2026, 11, 6));
        return () => [
          h('output', { 'data-testid': 'month' }, String(focused.value.getMonth() + 1)),
          example({
            focusedValue: focused.value,
            'onUpdate:focusedValue': (date: Date) => {
              focused.value = date;
            },
          }),
        ];
      },
    });
    mountView(() => h(Following));
    await userEvent.click(next());
    expect(heading()).toBe('January 2027');
    expect(screen.getByTestId('month').textContent).toBe('1');
  });

  it('emits the view the user chose and starts on defaultView', async () => {
    const onView = vi.fn();
    mountView(() => example({ defaultView: 'year', 'onUpdate:view': onView }));
    expect(query('.cck-calendar').getAttribute('data-view')).toBe('year');
    await userEvent.click(day('2026-01-01'));
    expect(onView).toHaveBeenCalledTimes(1);
    expect(onView.mock.calls[0]?.[0]).toBe('month');
  });

  it('shows another view at once over a bound view the parent keeps', async () => {
    const onView = vi.fn();
    mountView(() => example({ view: 'day', 'onUpdate:view': onView }));
    await userEvent.click(screen.getByRole('button', { name: /choose month and year/ }));
    expect(onView).toHaveBeenCalledWith('year');
    expect(query('.cck-calendar').getAttribute('data-view')).toBe('year');
  });
});
