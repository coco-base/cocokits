import { userEvent, type UserEvent } from '@testing-library/user-event';
import { h, nextTick, ref, shallowRef, type Component } from 'vue';
import { vi } from 'vitest';
import { DateFieldRoot } from '../../date-field';
import { DatePickerRoot, DateRangePickerRoot, type DateRange } from '../../date-picker';
import { TimeFieldRoot } from '../../time-field';
import { TimePickerRoot } from '../../time-picker';
import { mountView, pick } from './mount-helpers';

type Value = Date | DateRange | null;

/** One of the five controls that hold a date or a time, with the values and the keys its tests need. */
export interface DateTimeControl {
  readonly name: string;
  readonly component: Component;
  /** Makes the start value: each call gives new objects of the same time. */
  readonly start: () => Value;
  /** Makes another value, which is above `max`. */
  readonly other: () => Value;
  /** A limit between the start value and the other value. */
  readonly max: Date | string;
  /** The editable segments, in the order of the page. */
  readonly units: readonly string[];
  /** The unit that the tests step and clear. */
  readonly unit: string;
  /** What to type into each segment, so that an empty control gets a value. */
  readonly keys: readonly string[];
}

const at = (day: number, hours = 0): Date => new Date(2026, 11, day, hours, 30);
const time = { start: () => at(5, 9), other: () => at(5, 15), max: '12:00', unit: 'hour' } as const;
const date = { start: () => at(5), other: () => at(20), max: new Date(2026, 11, 15), unit: 'day' } as const;
const DATE_UNITS = ['month', 'day', 'year'] as const;
const DATE_KEYS = ['12', '05', '2026'] as const;
const TIME_UNITS = ['hour', 'minute', 'dayPeriod'] as const;
const TIME_KEYS = ['09', '30', 'a'] as const;

export const dateTimeControls: readonly DateTimeControl[] = [
  { name: 'DateField', component: DateFieldRoot as Component, ...date, units: DATE_UNITS, keys: DATE_KEYS },
  { name: 'TimeField', component: TimeFieldRoot as Component, ...time, units: TIME_UNITS, keys: TIME_KEYS },
  { name: 'DatePicker', component: DatePickerRoot as Component, ...date, units: DATE_UNITS, keys: DATE_KEYS },
  {
    name: 'DateRangePicker',
    component: DateRangePickerRoot as Component,
    start: () => ({ start: at(5), end: at(12) }),
    other: () => ({ start: at(20), end: at(24) }),
    max: date.max,
    unit: 'day',
    units: [...DATE_UNITS, ...DATE_UNITS],
    keys: [...DATE_KEYS, '12', '12', '2026'],
  },
  { name: 'TimePicker', component: TimePickerRoot as Component, ...time, units: TIME_UNITS, keys: TIME_KEYS },
];

/** The time or the two times of a value, so two values can be compared without their objects. */
export const timesOf = (value: Value): readonly number[] => {
  if (value === null) return [];
  return value instanceof Date ? [value.getTime()] : [value.start.getTime(), value.end.getTime()];
};

/** What {@link renderInForm} returns. */
export interface FormHost {
  readonly user: UserEvent;
  /** The values that the control reported, in order. */
  readonly reports: Value[];
  /** The value that the parent holds now. */
  readonly value: () => Value;
  /** The parent writes a value. */
  readonly setValue: (value: Value) => Promise<void>;
  /** The exposed `reset()` of the control. */
  readonly callReset: () => Promise<void>;
  /** The native reset of the form. */
  readonly resetForm: () => Promise<void>;
  /** Asks for a native submit, as the submit button does. */
  readonly submit: () => Promise<void>;
  readonly root: () => HTMLElement;
  readonly hiddenInput: () => HTMLInputElement;
  /** The segment of a unit; in a range the one of the start. */
  readonly segment: (unit: string) => HTMLElement;
  /** The texts of the editable segments. */
  readonly shown: () => string[];
  /** Types a value into every segment. */
  readonly fill: () => Promise<void>;
  /** Clears every segment. */
  readonly clear: () => Promise<void>;
}

// Vue reports a form reset in the next task, and the focus of a blocked submit moves in one too.
async function settle(): Promise<void> {
  for (let round = 0; round < 2; round += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/**
 * Mounts a control in a form, with its value bound to a parent that keeps the very object it was given. The warnings of
 * the console are silent, because a Date picker field has no name of its own in these tests.
 */
export async function renderInForm(
  control: DateTimeControl,
  start: Value,
  props: Record<string, unknown> = {},
): Promise<FormHost> {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const user = userEvent.setup();
  const reports: Value[] = [];
  const value = shallowRef<Value>(start);
  const handle = ref<{ reset(): void } | null>(null);
  const { container } = mountView(() =>
    h(
      'form',
      {
        onSubmit: (event: Event) => {
          event.preventDefault();
        },
      },
      [
        h(control.component, {
          ref: handle,
          'aria-label': 'Visit',
          locale: 'en-US',
          modelValue: value.value,
          'onUpdate:modelValue': (next: Value) => {
            reports.push(next);
            value.value = next;
          },
          ...props,
        }),
      ],
    ),
  );
  await settle();
  const form = pick(container, 'form') as HTMLFormElement;
  const segments = (): HTMLElement[] => [...form.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
  const typeInEach = async (keys: readonly string[]): Promise<void> => {
    for (const [index, text] of keys.entries()) {
      await user.click(segments()[index]);
      await user.keyboard(text);
    }
    await settle();
  };
  return {
    user,
    reports,
    value: () => value.value,
    setValue: async (next) => {
      value.value = next;
      await settle();
    },
    callReset: async () => {
      handle.value?.reset();
      await settle();
    },
    resetForm: async () => {
      form.reset();
      await settle();
    },
    submit: async () => {
      form.requestSubmit();
      await settle();
    },
    root: () => form.firstElementChild as HTMLElement,
    hiddenInput: () => pick(form, 'input[aria-hidden="true"]') as HTMLInputElement,
    segment: (unit) => pick(form, `[role="spinbutton"][data-type="${unit}"]`),
    shown: () => segments().map((element) => element.textContent),
    fill: () => typeInEach(control.keys),
    clear: () => typeInEach(control.units.map(() => '{Backspace}{Backspace}{Backspace}{Backspace}')),
  };
}
