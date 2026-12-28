// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { day, example, focusedDay, rangeExample } from './fixtures';

afterEach(cleanup);

interface Handle {
  focus(options?: FocusOptions): void;
}

describe.each([
  ['Calendar', example],
  ['Range calendar', rangeExample],
])('%s focus()', (_name, make) => {
  it('focuses the day with the tab stop and reports nothing', () => {
    const calendar = ref<Handle | null>(null);
    const onFocus = vi.fn();
    mountView(() => make({ ref: calendar, 'onUpdate:focusedValue': onFocus }));
    calendar.value?.focus();
    expect(focusedDay()).toBe('2026-12-06');
    expect(onFocus).not.toHaveBeenCalled();
  });

  it('passes the options to that day', () => {
    const calendar = ref<Handle | null>(null);
    mountView(() => make({ ref: calendar }));
    const focus = vi.spyOn(day('2026-12-06'), 'focus');
    calendar.value?.focus({ preventScroll: true });
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    expect(focusedDay()).toBe('2026-12-06');
  });

  it('follows the tab stop after a move', async () => {
    const calendar = ref<Handle | null>(null);
    mountView(() => make({ ref: calendar }));
    day('2026-12-06').focus();
    await userEvent.keyboard('{ArrowRight}');
    day('2026-12-07').blur();
    calendar.value?.focus();
    expect(focusedDay()).toBe('2026-12-07');
  });

  it('does nothing in a disabled calendar', () => {
    const calendar = ref<Handle | null>(null);
    mountView(() => make({ ref: calendar, disabled: true }));
    expect(() => calendar.value?.focus()).not.toThrow();
    expect(calendar.value?.focus).toBeTypeOf('function');
    expect(document.activeElement).toBe(document.body);
  });
});
