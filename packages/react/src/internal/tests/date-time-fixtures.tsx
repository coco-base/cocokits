import { act, render, screen } from '@testing-library/react';
import { createRef, useState, type ReactElement, type Ref } from 'react';
import { vi } from 'vitest';
import type { DateRange } from '../../calendar';
import { DateField } from '../../date-field';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { TimeField } from '../../time-field';
import { TimePicker } from '../../time-picker';
import { must, nextTask, strict } from './choice-fixtures';

/** A value of a date or time control: a range picker holds two dates. */
export type ControlValue = Date | DateRange | null;

/** What a test gives a control. The value props go to it only when they are given. */
export interface ControlProps {
  readonly value?: ControlValue;
  readonly defaultValue?: ControlValue;
  readonly onValueChange?: (value: ControlValue, details: { readonly reason: string; readonly event: unknown }) => void;
  readonly required?: boolean;
  readonly touched?: boolean;
  readonly max?: string;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly onFocus?: () => void;
  readonly onBlur?: () => void;
}

/** The element of a control with its methods. */
export type ControlElement = HTMLDivElement & { focus: (options?: FocusOptions) => void; reset: () => void };

/** A control made of segments. */
export interface DateTimeRow {
  readonly name: string;
  readonly control: (props: ControlProps, ref: Ref<ControlElement>) => ReactElement;
  /** A value, and another one; both are new objects on each call. */
  readonly first: () => ControlValue;
  readonly second: () => ControlValue;
  /** The keys that fill the empty control from its first segment. */
  readonly keys: string;
  /** A `max` that `first` keeps and `second` breaks. */
  readonly max: string;
}

const range = (start: number, end: number): DateRange => ({
  start: new Date(2026, 11, start),
  end: new Date(2026, 11, end),
});
const names = { 'aria-label': 'When', locale: 'en-US' } as const;
const day = {
  first: () => new Date(2026, 11, 5, 9, 30),
  second: () => new Date(2026, 11, 25, 9, 30),
  keys: '12052026',
  max: '2026-12-20',
} as const;
const time = {
  first: () => new Date(2026, 11, 5, 9, 30),
  second: () => new Date(2026, 11, 5, 15, 30),
  keys: '0930a',
  max: '11:00',
} as const;

/** The five date and time controls that a form can hold. */
export const dateTimeRows: readonly DateTimeRow[] = [
  {
    name: 'DateField',
    control: (props, ref) => <DateField.Root {...names} {...(props as object)} ref={ref} />,
    ...day,
  },
  {
    name: 'TimeField',
    control: (props, ref) => <TimeField.Root {...names} {...(props as object)} ref={ref} />,
    ...time,
  },
  {
    name: 'DatePicker',
    control: (props, ref) => <DatePicker.Root {...names} {...(props as object)} ref={ref} />,
    ...day,
  },
  {
    name: 'DateRangePicker',
    control: (props, ref) => <DateRangePicker.Root {...names} {...(props as object)} ref={ref} />,
    first: () => range(5, 12),
    second: () => range(5, 25),
    keys: '1205202612122026',
    max: '2026-12-20',
  },
  {
    name: 'TimePicker',
    control: (props, ref) => <TimePicker.Root {...names} {...(props as object)} ref={ref} />,
    ...time,
  },
];

/** What {@link renderInForm} gives a test. */
export interface FormHost {
  /** What the control reported. */
  readonly onValueChange: ReturnType<typeof vi.fn<NonNullable<ControlProps['onValueChange']>>>;
  readonly element: () => ControlElement;
  readonly form: () => HTMLFormElement;
  /** Writes the value of a controlled control. The host renders again also when it writes the value it has. */
  readonly setValue: (value: ControlValue) => void;
  /** Resets the form and waits for the task in which the control hears of it. */
  readonly resetForm: () => Promise<void>;
  /** Submits the form as a button does, and lets a blocked submit move the focus. */
  readonly submit: () => Promise<void>;
}

/** Renders one control in a form, in StrictMode. With `value` in the props the host controls it. */
export function renderInForm({ control }: DateTimeRow, props: ControlProps = {}): FormHost {
  const onValueChange = vi.fn<NonNullable<ControlProps['onValueChange']>>();
  const ref = createRef<ControlElement>();
  let write: (value: ControlValue) => void = () => undefined;
  function Host(): ReactElement {
    const [value, setValue] = useState<ControlValue>(props.value ?? null);
    const [, setWrites] = useState(0);
    write = (next) => {
      setValue(next);
      setWrites((count) => count + 1);
    };
    const controlled = 'value' in props ? { value } : {};
    const change: ControlProps['onValueChange'] = (next, details) => {
      setValue(next);
      onValueChange(next, details);
    };
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        {control({ ...props, ...controlled, onValueChange: change }, ref)}
      </form>
    );
  }
  render(strict(<Host />));
  const form = (): HTMLFormElement => must(document.querySelector('form'));
  return {
    onValueChange,
    element: () => must(ref.current),
    form,
    setValue: (value) => {
      act(() => {
        write(value);
      });
    },
    resetForm: () =>
      act(async () => {
        form().reset();
        await nextTask();
      }),
    submit: () =>
      act(async () => {
        form().requestSubmit();
        await nextTask();
      }),
  };
}

export const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
/** The shown texts of the editable segments. */
export const shown = (): string[] => spinbuttons().map((element) => element.textContent);
