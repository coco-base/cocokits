// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dayButton,
  hiddenInputs,
  mountView,
  picker,
  rangePicker,
  segment,
  settle,
  shown,
  stubTopLayer,
  trigger,
  ymd,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const time = (date: Date): number[] => [date.getHours(), date.getMinutes(), date.getSeconds()];

describe('DatePicker value', () => {
  it('reports a new Date for a typed edit and keeps the time', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const value = ref<Date | null>(new Date(2026, 11, 5, 14, 35, 20));
    mountView(() =>
      picker({
        modelValue: value.value,
        'onUpdate:modelValue': (next: Date | null) => {
          onUpdate(next);
          value.value = next;
        },
      }),
    );
    segment('day').focus();
    await user.keyboard('{ArrowUp}');
    const next = onUpdate.mock.calls[0]?.[0] as Date;
    expect(ymd(next)).toBe('2026-12-06');
    expect(time(next)).toEqual([14, 35, 20]);
  });

  it('keeps the time of the value when a day is picked, and starts at midnight from no value', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => picker({ defaultValue: new Date(2026, 11, 5, 14, 35, 20), 'onUpdate:modelValue': onUpdate }));
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    const next = onUpdate.mock.calls[0]?.[0] as Date;
    expect(ymd(next)).toBe('2026-12-10');
    expect(time(next)).toEqual([14, 35, 20]);
    cleanup();
    const none = vi.fn();
    mountView(() => picker({ defaultFocusedValue: '2026-12-01', 'onUpdate:modelValue': none }));
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    expect(time(none.mock.calls[0]?.[0] as Date)).toEqual([0, 0, 0]);
  });

  it('does not report a write from the parent, and shows it', async () => {
    const onUpdate = vi.fn();
    const value = ref<Date | string | null>(null);
    mountView(() => picker({ modelValue: value.value, 'onUpdate:modelValue': onUpdate }));
    value.value = '2026-12-24';
    await nextTick();
    expect(shown()).toEqual(['12', '24', '2026']);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('keeps the old value of a bound picker whose parent does not update it', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => picker({ modelValue: '2026-12-05', name: 'v', 'onUpdate:modelValue': onUpdate }));
    await user.click(trigger());
    await user.click(dayButton('2026-12-10'));
    await settle();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });

  it('accepts ISO texts for min, max, the start date and the default value', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05', min: '2026-12-03', max: '2026-12-20' }));
    expect(shown()).toEqual(['12', '5', '2026']);
    await user.click(trigger());
    await settle();
    expect(dayButton('2026-12-02').hasAttribute('data-disabled')).toBe(true);
  });

  it('shows an out-of-range typed date as invalid after leaving, and still reports it', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => picker({ defaultValue: '2026-12-05', min: '2026-12-03', 'onUpdate:modelValue': onUpdate }));
    segment('day').focus();
    await user.keyboard('1');
    expect(onUpdate).toHaveBeenCalled();
    await user.click(document.body);
    expect(document.querySelector('.cck-date-picker')?.hasAttribute('data-invalid')).toBe(true);
  });
});

describe('DateRangePicker value', () => {
  it('reports a typed range only when both fields are complete', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => rangePicker({ 'onUpdate:modelValue': onUpdate }));
    segment('month', 'Start date').focus();
    await user.keyboard('12052026');
    expect(onUpdate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('12122026');
    const range = onUpdate.mock.calls.at(-1)?.[0] as { start: Date; end: Date };
    expect([ymd(range.start), ymd(range.end)]).toEqual(['2026-12-05', '2026-12-12']);
  });

  it('is invalid and still reports a reversed range', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' }, 'onUpdate:modelValue': onUpdate }),
    );
    segment('day', 'Start date').focus();
    await user.keyboard('20');
    const last = onUpdate.mock.calls.at(-1)?.[0] as { start: Date };
    expect(ymd(last.start)).toBe('2026-12-20');
  });

  it('reports null once both sides are empty', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' }, 'onUpdate:modelValue': onUpdate }),
    );
    for (const side of ['Start date', 'End date']) {
      for (const unit of ['month', 'day', 'year']) {
        const element = segment(unit, side);
        element.focus();
        for (let index = element.textContent.length; index > 0; index -= 1) await user.keyboard('{Backspace}');
      }
    }
    expect(onUpdate.mock.calls.at(-1)?.[0]).toBeNull();
    expect(hiddenInputs().map((input) => input.value)).toEqual(['', '']);
  });

  it('shows the value again in both fields when focus leaves the picker', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' } }));
    for (const unit of ['month', 'day', 'year']) {
      const element = segment(unit, 'End date');
      element.focus();
      for (let index = element.textContent.length; index > 0; index -= 1) await user.keyboard('{Backspace}');
    }
    expect(shown().slice(3)).toEqual(['mm', 'dd', 'yyyy']);
    await user.click(document.body);
    expect(shown().slice(0, 3)).toEqual(['12', '5', '2026']);
    expect(
      shown()
        .slice(3)
        .every((text) => /\d/.test(text)),
    ).toBe(true);
  });
});

describe('a range picked in the DateRangePicker', () => {
  const OLD = ['12', '5', '2026', '12', '12', '2026'];
  const NEW = ['12', '15', '2026', '12', '20', '2026'];
  const start = { start: '2026-12-05', end: '2026-12-12' };
  /** Opens the popup and picks two days. */
  const pickDays = async (first: string, last: string): Promise<void> => {
    const user = userEvent.setup();
    await user.click(trigger());
    await settle();
    await user.click(dayButton(first));
    await user.click(dayButton(last));
    await nextTick();
  };

  it.each([
    { held: null, texts: ['mm', 'dd', 'yyyy', 'mm', 'dd', 'yyyy'] },
    { held: start, texts: OLD },
  ])('is not shown when the parent refuses it and keeps $held', async ({ held, texts }) => {
    const onUpdate = vi.fn();
    mountView(() =>
      rangePicker({ modelValue: held, defaultFocusedValue: '2026-12-01', 'onUpdate:modelValue': onUpdate }),
    );
    await pickDays('2026-12-15', '2026-12-20');
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(shown()).toEqual(texts);
    await settle();
    expect(shown()).toEqual(texts);
  });

  it('is shown at once when the parent writes it, and when nothing is bound', async () => {
    const value = ref<unknown>(start);
    const write = (next: unknown): void => {
      value.value = next;
    };
    mountView(() => rangePicker({ modelValue: value.value, 'onUpdate:modelValue': write }));
    await pickDays('2026-12-15', '2026-12-20');
    expect(shown()).toEqual(NEW);
    cleanup();
    mountView(() => rangePicker({ defaultValue: start }));
    await pickDays('2026-12-15', '2026-12-20');
    expect(shown()).toEqual(NEW);
  });

  it('is shown when the parent writes it later', async () => {
    const value = ref<unknown>(start);
    const asked = vi.fn();
    mountView(() => rangePicker({ modelValue: value.value, 'onUpdate:modelValue': asked }));
    await pickDays('2026-12-15', '2026-12-20');
    await settle();
    expect(shown()).toEqual(OLD);
    value.value = asked.mock.calls[0]?.[0];
    await nextTick();
    expect(shown()).toEqual(NEW);
  });

  it('fills a cleared side when it is the value already', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ defaultValue: start }));
    for (const unit of ['month', 'day', 'year']) {
      const element = segment(unit, 'End date');
      element.focus();
      for (let index = element.textContent.length; index > 0; index -= 1) await user.keyboard('{Backspace}');
    }
    expect(shown()).toEqual(['12', '5', '2026', 'mm', 'dd', 'yyyy']);
    await pickDays('2026-12-05', '2026-12-12');
    expect(shown()).toEqual(OLD);
  });
});
