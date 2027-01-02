import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment, StrictMode, useEffect, useState, type ReactElement } from 'react';
import { Autocomplete } from '../../autocomplete';
import { ChipList } from '../../chip-list';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { FormField } from '../../form-field';
import { Select } from '../../select';
import { TimePicker } from '../../time-picker';
import { Tooltip } from '../../tooltip';
import { must, nextFrame, nextTask } from './choice-fixtures';
import { BlurInCommit } from './focus-fixtures';

interface Details {
  readonly reason: string;
  readonly event: Event | null;
  readonly cancel: () => void;
}
type OnOpenChange = (open: boolean, details?: Details) => void;
interface ControlProps {
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly options?: readonly never[];
  /** The Tooltip has no text to show. */
  readonly isEmpty?: boolean;
  readonly onOpenChange?: OnOpenChange;
  readonly onValueChange?: (value: unknown) => void;
}
/** One control of the table. */
export interface Row {
  readonly name: string;
  readonly control: (props: ControlProps) => ReactElement;
  /** The element that opens the overlay. */
  readonly opener: () => HTMLElement;
  /** The overlay. */
  readonly content: string;
  /** Opens without a click. */
  readonly byFocus?: boolean;
  /** `onOpenChange` gets no details. */
  readonly plain?: boolean;
  readonly locks: readonly Lock[];
}
type Lock =
  'disabled' | 'readOnly' | 'FormField disabled' | 'FormField readOnly' | 'fieldset' | 'no option' | 'no text';

export const names = { 'aria-label': 'When', locale: 'en-US' } as const;
// By selector: a query by role reads the style of every element, which is slow beside an open calendar.
const opener = (selector: string) => (): HTMLElement => must(document.querySelector<HTMLElement>(selector));
const combobox = opener('[role="combobox"]');
const LOCKS = ['disabled', 'readOnly', 'FormField disabled', 'FormField readOnly', 'fieldset'] as const;

const rows: readonly Row[] = [
  {
    name: 'Select',
    control: (props) => (
      <Select.Root {...props}>
        <Select.Trigger>
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
        <Select.Content>
          <Select.Item value="a">A</Select.Item>
        </Select.Content>
      </Select.Root>
    ),
    opener: combobox,
    content: '[role="listbox"]',
    locks: LOCKS,
  },
  {
    name: 'Select with a div as its trigger',
    control: (props) => (
      <Select.Root {...props}>
        <Select.Trigger nativeButton={false} render={<div />}>
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
        <Select.Content>
          <Select.Item value="a">A</Select.Item>
        </Select.Content>
      </Select.Root>
    ),
    opener: combobox,
    content: '[role="listbox"]',
    locks: LOCKS,
  },
  {
    name: 'Autocomplete',
    control: (props) => (
      <Autocomplete.Root {...props}>
        <Autocomplete.Input />
        <Autocomplete.Content>
          <Autocomplete.Item value="a">A</Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
    opener: combobox,
    content: '[role="listbox"]',
    plain: true,
    locks: LOCKS,
  },
  {
    name: 'Autocomplete with a FormField around its input',
    control: ({ disabled, readOnly, ...props }) => (
      <Autocomplete.Root {...props}>
        <FormField disabled={disabled} readOnly={readOnly}>
          <Autocomplete.Input />
        </FormField>
        <Autocomplete.Content>
          <Autocomplete.Item value="a">A</Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
    opener: combobox,
    content: '[role="listbox"]',
    plain: true,
    // The field nearest to the input counts, so the FormField around the Root does not lock it.
    locks: ['disabled', 'readOnly', 'fieldset'],
  },
  {
    name: 'Autocomplete in a Chip list',
    control: ({ disabled, readOnly, ...props }) => (
      <Autocomplete.Root {...props}>
        <ChipList aria-label="Letters" disabled={disabled} readOnly={readOnly} />
        <Autocomplete.Content>
          <Autocomplete.Item value="a">A</Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
    opener: combobox,
    content: '[role="listbox"]',
    plain: true,
    locks: LOCKS,
  },
  {
    name: 'DatePicker',
    control: (props) => <DatePicker.Root {...names} {...props} />,
    opener: opener('.cck-date-picker__trigger'),
    content: '.cck-date-picker__content',
    locks: LOCKS,
  },
  {
    name: 'DateRangePicker',
    control: (props) => <DateRangePicker.Root {...names} {...props} />,
    opener: opener('.cck-date-picker__trigger'),
    content: '.cck-date-picker__content',
    locks: LOCKS,
  },
  {
    name: 'TimePicker',
    control: (props) => <TimePicker.Root min="09:00" max="10:00" {...names} {...props} />,
    opener: opener('.cck-time-picker__trigger'),
    content: '[role="listbox"]',
    locks: [...LOCKS, 'no option'],
  },
  {
    name: 'Tooltip',
    control: ({ disabled, open, defaultOpen, onOpenChange, isEmpty = false }) => (
      <Tooltip.Root disabled={disabled} open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        <Tooltip.Trigger>Copy</Tooltip.Trigger>
        <Tooltip.Content>{isEmpty ? null : 'Copy the link'}</Tooltip.Content>
      </Tooltip.Root>
    ),
    opener: opener('.cck-tooltip__trigger'),
    content: '.cck-tooltip__content',
    byFocus: true,
    locks: ['disabled', 'no text'],
  },
];

/** One control with one of its locks. */
export interface Case extends Row {
  readonly lock: Lock;
}

/** Every control with each of its locks. */
export const table: readonly Case[] = rows.flatMap((row) => row.locks.map((lock) => ({ ...row, lock })));
const isList = ({ name }: Case): boolean => /^(Select|Autocomplete)/.test(name);
/** The Select and the Autocomplete. */
export const lists: readonly Case[] = table.filter(isList);
/** The pickers and the Tooltip. */
export const pickers: readonly Case[] = table.filter((row) => !isList(row));
/** Each control with one lock, for a case that is the same with every lock. */
export const withOneLock = (cases: readonly Case[]): readonly Case[] =>
  cases.filter((row, index) => cases.findIndex(({ name }) => name === row.name) === index);

/** Waits for React, and for an exit animation that is not there. */
export const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });

const own = (lock: Lock): ControlProps => {
  if (lock === 'no option') return { options: [] };
  if (lock === 'no text') return { isEmpty: true };
  return lock === 'disabled' || lock === 'readOnly' ? { [lock]: true } : {};
};

/** The control, in a FormField and a fieldset, with its lock. */
function view({ control, lock }: Case, isLocked: boolean, props: ControlProps): ReactElement {
  return (
    <>
      <fieldset disabled={isLocked && lock === 'fieldset'}>
        <FormField
          disabled={isLocked && lock === 'FormField disabled'}
          readOnly={isLocked && lock === 'FormField readOnly'}
        >
          {control({ ...props, ...(isLocked && own(lock)) })}
        </FormField>
      </fieldset>
      <BlurInCommit when={isLocked} />
      <button type="button">after</button>
    </>
  );
}

/** How {@link setup} renders the control and what its parent does. */
export interface Options {
  readonly isLocked?: boolean;
  /** What the parent passes at first; `undefined` leaves the overlay unbound. */
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  /** What the parent does with a report. */
  readonly answer?: (open: boolean, set: (open: boolean) => void, details: Details | undefined) => void;
  /** The parent passes `true` again in an effect after each `false`. */
  readonly keepsOpen?: boolean;
  readonly isStrict?: boolean;
}

/** What the parent passes next. */
interface Next {
  readonly locked?: boolean;
  readonly open?: boolean;
}

type Report = readonly [open: boolean, reason?: string, event?: Event | null];

/** What a test does with the rendered control. */
export interface Rendered {
  readonly reports: Report[];
  /** The values that it reported. A lock reports none. */
  readonly values: unknown[];
  /** The `open` that the parent holds now. */
  readonly held: () => boolean | undefined;
  /** Changes the lock and the `open` of the parent in one render. */
  readonly set: (next: Next) => Promise<void>;
  readonly setLocked: (locked: boolean) => Promise<void>;
  readonly setOpen: (open: boolean) => Promise<void>;
  readonly isShown: () => boolean;
  readonly openByUser: () => Promise<void>;
}

/** Renders the control in a parent, and returns what it reported and how to change what the parent passes. */
export async function setup(row: Case, options: Options = {}): Promise<Rendered> {
  const reports: Report[] = [];
  const values: unknown[] = [];
  const parent: { held: boolean | undefined; set: (next: Next) => void } = { held: options.open, set: () => undefined };
  function Parent(): ReactElement {
    const [isLocked, setLocked] = useState(options.isLocked ?? false);
    const [open, setOpen] = useState(options.open);
    useEffect(() => {
      parent.held = open;
      parent.set = (next) => {
        if (next.locked !== undefined) setLocked(next.locked);
        if (next.open !== undefined) setOpen(next.open);
      };
      if (options.keepsOpen === true && open === false) setOpen(true);
    }, [open]);
    return view(row, isLocked, {
      ...(open !== undefined && { open }),
      ...(options.defaultOpen !== undefined && { defaultOpen: options.defaultOpen }),
      onOpenChange: (next, details) => {
        reports.push(details ? [next, details.reason, details.event] : [next]);
        options.answer?.(next, setOpen, details);
      },
      onValueChange: (value) => {
        values.push(value);
      },
    });
  }
  const Mode = options.isStrict === false ? Fragment : StrictMode;
  render(
    <Mode>
      <Parent />
    </Mode>,
  );
  await settle();
  const set = async (next: Next): Promise<void> => {
    act(() => {
      parent.set(next);
    });
    await settle();
  };
  return {
    reports,
    values,
    held: () => parent.held,
    set,
    setLocked: (locked: boolean) => set({ locked }),
    setOpen: (open: boolean) => set({ open }),
    isShown: () => document.querySelector(row.content) !== null,
    openByUser: async () => {
      const user = userEvent.setup({ delay: null });
      if (row.byFocus) {
        act(() => {
          (document.activeElement as HTMLElement).blur();
        });
        reports.length = 0;
        await user.tab();
      } else await user.click(row.opener());
      await settle();
    },
  };
}

/** What a close by the lock reports. */
export const closed = ({ plain }: Row): readonly unknown[] => (plain ? [false] : [false, 'disabled', null]);
