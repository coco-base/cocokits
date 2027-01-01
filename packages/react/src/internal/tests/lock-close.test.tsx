// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Fragment, StrictMode, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { ChipList } from '../../chip-list';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { FormField } from '../../form-field';
import { Select } from '../../select';
import { TimePicker } from '../../time-picker';
import { stubTopLayer } from '../../time-picker/tests/fixtures';
import { Tooltip } from '../../tooltip';
import { must, nextFrame, nextTask } from './choice-fixtures';
import { BlurInCommit, loseFocusToPage } from './focus-fixtures';

beforeEach(() => {
  stubTopLayer();
  // A Time picker without options logs that it has nothing to choose from.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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
}
interface Row {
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

const names = { 'aria-label': 'When', locale: 'en-US' } as const;
const combobox = (): HTMLElement => screen.getByRole('combobox');
const button = (name: string) => (): HTMLElement => screen.getByRole('button', { name });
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
    opener: button('Open calendar'),
    content: '.cck-date-picker__content',
    locks: LOCKS,
  },
  {
    name: 'DateRangePicker',
    control: (props) => <DateRangePicker.Root {...names} {...props} />,
    opener: button('Open calendar'),
    content: '.cck-date-picker__content',
    locks: LOCKS,
  },
  {
    name: 'TimePicker',
    control: (props) => <TimePicker.Root min="09:00" max="10:00" {...names} {...props} />,
    opener: () => must(document.querySelector<HTMLElement>('.cck-time-picker__trigger')),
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
    opener: button('Copy'),
    content: '.cck-tooltip__content',
    byFocus: true,
    locks: ['disabled', 'no text'],
  },
];

const table = rows.flatMap((row) => row.locks.map((lock) => ({ ...row, lock })));
type Case = (typeof table)[number];

const settle = (): Promise<void> =>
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
      <BlurInCommit when={isLocked && lock === 'fieldset'} />
      <button type="button">after</button>
    </>
  );
}

interface Options {
  readonly isLocked?: boolean;
  /** What the parent passes at first; `undefined` leaves the overlay unbound. */
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  /** What the parent does with a report. */
  readonly answer?: (open: boolean, set: (open: boolean) => void, details: Details | undefined) => void;
  readonly isStrict?: boolean;
}

/** Renders the control in a parent; the setters change the lock and the `open` of the parent. */
async function setup(row: Case, options: Options = {}) {
  const reports: (readonly [open: boolean, reason?: string, event?: Event | null])[] = [];
  const parent: Record<'lock' | 'open', (next: boolean) => void> = { lock: () => undefined, open: () => undefined };
  function Parent(): ReactElement {
    const [isLocked, setLocked] = useState(options.isLocked ?? false);
    const [open, setOpen] = useState(options.open);
    parent.lock = setLocked;
    parent.open = setOpen;
    return view(row, isLocked, {
      ...(open !== undefined && { open }),
      ...(options.defaultOpen !== undefined && { defaultOpen: options.defaultOpen }),
      onOpenChange: (next, details) => {
        reports.push(details ? [next, details.reason, details.event] : [next]);
        options.answer?.(next, setOpen, details);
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
  const change = (key: 'lock' | 'open') => async (next: boolean) => {
    act(() => {
      parent[key](next);
    });
    await settle();
  };
  return {
    reports,
    setLocked: change('lock'),
    setOpen: change('open'),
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

const closed = ({ plain }: Row): readonly unknown[] => (plain ? [false] : [false, 'disabled', null]);

describe.each(table)('a lock that closes an overlay: $name, $lock', (row) => {
  it.each([{ isStrict: true }, { isStrict: false }])(
    'reports once, and only the user opens it again (StrictMode: $isStrict)',
    async ({ isStrict }) => {
      const { reports, isShown, openByUser, setLocked } = await setup(row, { isStrict });
      await openByUser();
      expect(isShown()).toBe(true);
      expect(reports.map(([open]) => open)).toEqual([true]);
      reports.length = 0;
      await setLocked(true);
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
      // The blur that a browser sends for the locked element adds nothing.
      await loseFocusToPage();
      await settle();
      expect(reports).toHaveLength(1);
      await setLocked(false);
      expect(isShown()).toBe(false);
      expect(reports).toHaveLength(1);
      reports.length = 0;
      await openByUser();
      expect(isShown()).toBe(true);
      expect(reports.map(([open]) => open)).toEqual([true]);
    },
  );

  it('reports to a parent that takes the close', async () => {
    const { reports, isShown, setLocked, setOpen } = await setup(row, {
      open: true,
      answer: (open, set) => {
        set(open);
      },
    });
    expect(isShown()).toBe(true);
    await setLocked(true);
    expect(reports).toEqual([closed(row)]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    await setOpen(true);
    expect(isShown()).toBe(true);
    expect(reports).toHaveLength(1);
  });

  it.each([
    { how: 'ignores the report', answer: undefined },
    {
      how: 'always answers true',
      answer: (_: boolean, set: (open: boolean) => void) => {
        set(true);
      },
    },
  ])('stays closed for a parent that $how, until it passes a changed value', async ({ answer }) => {
    const { reports, isShown, setLocked, setOpen } = await setup(row, { open: true, answer });
    expect(isShown()).toBe(true);
    await setLocked(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([closed(row)]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    await setOpen(false);
    await setOpen(true);
    expect(isShown()).toBe(true);
    expect(reports).toHaveLength(1);
  });

  it('closes one that the user opened over a false `open` of the parent', async () => {
    const { reports, isShown, openByUser, setLocked } = await setup(row, { open: false });
    await openByUser();
    expect(isShown()).toBe(true);
    reports.length = 0;
    await setLocked(true);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([closed(row)]);
  });

  it('reports once when the parent opens it during the lock', async () => {
    const { reports, isShown, setLocked, setOpen } = await setup(row, { open: false, isLocked: true });
    await setOpen(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([closed(row)]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toHaveLength(1);
  });

  it.each([{ open: true }, { defaultOpen: true }])(
    'reports nothing for a lock of the first render: %o',
    async (start) => {
      const { reports, isShown, setLocked } = await setup(row, { ...start, isLocked: true });
      expect(isShown()).toBe(false);
      await setLocked(false);
      expect(isShown()).toBe(false);
      expect(reports).toEqual([]);
    },
  );

  it('reports nothing when it was closed already', async () => {
    const { reports, setLocked } = await setup(row);
    await setLocked(true);
    await setLocked(false);
    expect(reports).toEqual([]);
  });

  it.skipIf(row.plain)('closes also when the parent cancels', async () => {
    const { reports, isShown, setLocked } = await setup(row, {
      defaultOpen: true,
      answer: (_open, _set, details) => {
        details?.cancel();
      },
    });
    expect(isShown()).toBe(true);
    await setLocked(true);
    expect(isShown()).toBe(false);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([closed(row)]);
  });
});

describe('a disabled element of the author in a Time picker', () => {
  it.each([
    { kind: 'button', element: <button type="button" disabled /> },
    { kind: 'input', element: <input disabled aria-label="Note" /> },
  ])('does not lock it: $kind', async ({ element }) => {
    render(
      <StrictMode>
        <TimePicker.Root defaultOpen min="09:00" max="10:00" {...names}>
          {element}
          <TimePicker.Field />
          <TimePicker.Trigger />
          <TimePicker.Content />
        </TimePicker.Root>
      </StrictMode>,
    );
    await settle();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
  });
});

// Firefox and WebKit take the focus before the control hears of its fieldset. They never take it from a div.
describe.each(table.filter(({ lock, name }) => lock === 'fieldset' && !/^Date|div/.test(name)))(
  'the blur before the lock is known: $name',
  (row) => {
    it('reports the close once, as the close by the lock', async () => {
      const { reports, isShown, openByUser } = await setup(row);
      await openByUser();
      reports.length = 0;
      act(() => {
        must(document.querySelector('fieldset')).disabled = true;
      });
      await loseFocusToPage();
      await settle();
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
    });
  },
);
