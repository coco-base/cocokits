// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '../../popover';
import { DatePickerCalendar, DatePickerContent, DatePickerField, DatePickerTrigger } from '../index';
import {
  content,
  dayButton,
  hiddenInputs,
  mountView,
  picker,
  rangePicker,
  root,
  settle,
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

const selectedDays = (): (string | undefined)[] =>
  [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger[data-selected]')]
    .filter((element) => !element.hasAttribute('data-outside-month'))
    .map((element) => element.dataset.value);

describe('a parent that did not store a change, and answers the next one with the value shown before it', () => {
  it('keeps the popup open when it answers a close with `true`', async () => {
    const user = userEvent.setup();
    const open = shallowRef(false);
    const reports: boolean[] = [];
    mountView(() =>
      picker({
        open: open.value,
        'onUpdate:open': (next: boolean) => {
          reports.push(next);
          if (!next) open.value = true;
        },
      }),
    );
    await user.click(trigger());
    await settle();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await settle();
    expect(reports).toEqual([true, false]);
    expect(root().dataset.state).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(content()).not.toBeNull();
  });

  it('marks the day of the value in the calendar', async () => {
    const user = userEvent.setup();
    const value = shallowRef<Date | null>(new Date(2026, 11, 5));
    mountView(() =>
      picker({
        modelValue: value.value,
        name: 'day',
        closeOnSelect: false,
        'onUpdate:modelValue': (next: Date) => {
          if (ymd(next) === '2026-12-15') value.value = new Date(2026, 11, 10);
        },
      }),
    );
    await user.click(trigger());
    await settle();
    await user.click(dayButton('2026-12-10'));
    await user.click(dayButton('2026-12-15'));
    await nextTick();
    expect(hiddenInputs()[0]?.value).toBe('2026-12-10');
    expect(selectedDays()).toEqual(['2026-12-10']);
  });

  it('marks the days of the value in the calendar of a range', async () => {
    const user = userEvent.setup();
    const range = (start: number, end: number): object => ({
      start: new Date(2026, 11, start),
      end: new Date(2026, 11, end),
    });
    const value = shallowRef(range(5, 6));
    let count = 0;
    mountView(() =>
      rangePicker({
        modelValue: value.value,
        startName: 'from',
        endName: 'to',
        closeOnSelect: false,
        'onUpdate:modelValue': () => {
          count += 1;
          if (count === 2) value.value = range(10, 11);
        },
      }),
    );
    await user.click(trigger());
    await settle();
    for (const day of ['10', '11', '15', '16']) await user.click(dayButton(`2026-12-${day}`));
    await nextTick();
    expect(count).toBe(2);
    expect(hiddenInputs().map((input) => input.value)).toEqual(['2026-12-10', '2026-12-11']);
    expect(selectedDays()).toEqual(['2026-12-10', '2026-12-11']);
  });
});

it('a Popover inside the popup of a picker keeps its own open state', async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  mountView(() =>
    picker({ defaultOpen: true, 'onUpdate:open': onOpen }, () => [
      h(DatePickerField),
      h(DatePickerTrigger),
      h(DatePickerContent, null, () => [
        h(DatePickerCalendar),
        h(PopoverRoot, null, () => [
          h(PopoverTrigger, null, () => 'Help'),
          h(PopoverContent, { 'aria-label': 'Help' }, () => 'Pick a day.'),
        ]),
      ]),
    ]),
  );
  await settle();
  const help = screen.getByRole('button', { name: 'Help' });
  expect(help.getAttribute('aria-expanded')).toBe('false');
  await user.click(help);
  await settle();
  expect(help.getAttribute('aria-expanded')).toBe('true');
  expect(onOpen).not.toHaveBeenCalled();
});
