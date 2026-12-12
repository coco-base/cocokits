// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { content, mountView, must, picker, root, segment, settle, shown, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** A controlled picker; the values it reported are in `values`. */
function controlled(props: Record<string, unknown>, start: Date | null): (Date | null)[] {
  const values: (Date | null)[] = [];
  const value = ref<Date | null>(start);
  mountView(() =>
    picker({
      ...props,
      modelValue: value.value,
      'onUpdate:modelValue': (next: Date | null) => {
        values.push(next);
        value.value = next;
      },
    }),
  );
  return values;
}

describe('DatePicker minView', () => {
  it('shows year and month segments with month, and the year alone with year', () => {
    mountView(() => picker({ minView: 'month', modelValue: new Date(2026, 11, 20, 9, 30) }));
    expect(shown()).toEqual(['12', '2026']);
    expect(root().hasAttribute('minview')).toBe(false);
    cleanup();
    mountView(() => picker({ minView: 'year', modelValue: new Date(2026, 11, 20) }));
    expect(shown()).toEqual(['2026']);
  });

  it('shows the day segments with no minView', () => {
    mountView(() => picker({ modelValue: new Date(2026, 11, 20) }));
    expect(shown()).toEqual(['12', '20', '2026']);
  });

  it('a typed month reports the first day and keeps the time of the old value', async () => {
    const values = controlled({ minView: 'month' }, new Date(2026, 10, 20, 9, 30));
    await userEvent.setup().click(segment('month'));
    await userEvent.keyboard('12');
    expect(values.at(-1)).toEqual(new Date(2026, 11, 1, 9, 30));
    expect(shown()).toEqual(['12', '2026']);
  });

  it('a typed month starting before min reports min', async () => {
    const values = controlled({ minView: 'month', min: '2026-12-15' }, new Date(2026, 10, 20, 9, 30));
    await userEvent.setup().click(segment('month'));
    await userEvent.keyboard('12');
    expect(values.at(-1)).toEqual(new Date(2026, 11, 15, 9, 30));
  });

  it('a typed year reports January first', async () => {
    const values = controlled({ minView: 'year' }, new Date(2026, 5, 20, 9, 30));
    await userEvent.setup().click(segment('year'));
    await userEvent.keyboard('2028');
    expect(values.at(-1)).toEqual(new Date(2028, 0, 1, 9, 30));
    expect(shown()).toEqual(['2028']);
  });

  it('opens the calendar in the month view, and a month pick sets the value and closes', async () => {
    const user = userEvent.setup();
    const values = controlled({ minView: 'month' }, new Date(2026, 5, 20, 13, 45));
    await user.click(trigger());
    await settle();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('month');
    const march = [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find(
      (cell) => cell.textContent === 'Mar',
    );
    await user.click(must(march));
    await settle();
    expect(values.at(-1)).toEqual(new Date(2026, 2, 1, 13, 45));
    expect(content()).toBeNull();
  });

  it('never opens finer than minView, even with defaultView day', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ minView: 'year', defaultView: 'day' }));
    await user.click(trigger());
    await settle();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('year');
  });

  it('keeps the day view by default', async () => {
    const user = userEvent.setup();
    mountView(() => picker({}));
    await user.click(trigger());
    await settle();
    expect(document.querySelector('.cck-calendar')?.getAttribute('data-view')).toBe('day');
  });

  it('a value from code is shown by its month and is not changed', () => {
    const values = controlled({ minView: 'month' }, new Date(2026, 11, 20, 9, 30));
    expect(shown()).toEqual(['12', '2026']);
    expect(values).toEqual([]);
  });
});
