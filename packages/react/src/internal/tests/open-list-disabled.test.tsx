// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { Select } from '../../select';
import { stubTopLayer } from '../../select/tests/fixtures';
import { nextFrame, nextTask, strict } from './choice-fixtures';
import { sources, type Source } from './disabled-while-focused-fixtures';
import { BlurInCommit, loseFocusUnheard } from './focus-fixtures';

const onFocus = vi.fn();
const onBlur = vi.fn();
const onOpenChange = vi.fn();
const onValueChange = vi.fn();

beforeEach(() => {
  stubTopLayer();
  for (const callback of [onFocus, onBlur, onOpenChange, onValueChange]) callback.mockClear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Lock = 'disabled' | 'readOnly';
interface ListProps {
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
}
interface ListRow {
  readonly name: string;
  readonly control: (props: ListProps) => ReactElement;
}

const select = (props: ListProps, hasSearch: boolean): ReactElement => (
  <Select.Root {...props} filter={hasSearch} onOpenChange={onOpenChange} onValueChange={onValueChange}>
    <Select.Trigger data-testid="target" onFocus={onFocus} onBlur={onBlur}>
      <Select.Value placeholder="Pick" />
    </Select.Trigger>
    <Select.Content>
      {hasSearch && (
        <Select.Header>
          <Select.Search />
        </Select.Header>
      )}
      <Select.Item value="a">A</Select.Item>
    </Select.Content>
  </Select.Root>
);

/** The lists that open while the focus stays on the control. */
const rows: readonly ListRow[] = [
  { name: 'Select', control: (props) => select(props, false) },
  {
    name: 'Autocomplete',
    control: (props) => (
      <Autocomplete.Root {...props} onOpenChange={onOpenChange} onValueChange={onValueChange}>
        <Autocomplete.Input data-testid="target" onFocus={onFocus} onBlur={onBlur} />
        <Autocomplete.Content>
          <Autocomplete.Item value="a">A</Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
  },
];
const table = rows.flatMap((row) => sources.map((source) => ({ ...row, source })));
const searchable: ListRow = { name: 'Select with a search', control: (props) => select(props, true) };

const tree = ({ control }: ListRow, source: Source, isLocked: boolean, lock: Lock): ReactElement => (
  <>
    {strict(
      <fieldset disabled={source === 'fieldset' && isLocked}>
        <FormField
          data-testid="field"
          label={<Label>Name</Label>}
          {...(source === 'FormField' && { [lock]: isLocked })}
        >
          {control(source === 'own prop' ? { [lock]: isLocked } : {})}
        </FormField>
      </fieldset>,
    )}
    <button type="button">after</button>
  </>
);

const field = (): HTMLElement => screen.getByTestId('field');
const target = (): HTMLElement => screen.getByTestId('target');
const marks = (): number => document.querySelectorAll('[data-focused]').length;
const settle = (): Promise<void> =>
  act(async () => {
    await nextTask();
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const focusOn = async (element: HTMLElement): Promise<void> => {
  act(() => {
    element.focus();
  });
  await settle();
};

/** Opens the list with a click and returns the setter of the lock. */
async function setup(row: ListRow, source: Source, lock: Lock = 'disabled'): Promise<(isLocked: boolean) => void> {
  const { rerender } = render(tree(row, source, false, lock));
  await userEvent.setup().click(target());
  expect(screen.queryByRole('listbox')).not.toBeNull();
  expect(marks()).toBeGreaterThan(0);
  // The key highlights the option, which a leave with Tab would choose.
  await userEvent.setup().keyboard('{ArrowDown}');
  onOpenChange.mockClear();
  return (isLocked) => {
    rerender(tree(row, source, isLocked, lock));
  };
}

function expectLeftOnce(): void {
  expect(screen.queryByRole('listbox')).toBeNull();
  // The lock reports its close once, and the blur adds nothing.
  expect(onOpenChange).toHaveBeenCalledOnce();
  expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
  expect(onValueChange).not.toHaveBeenCalled();
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(field().hasAttribute('data-touched')).toBe(true);
  expect(marks()).toBe(0);
}

/** A new visit reports one focus and one blur. */
async function expectNextVisit(): Promise<void> {
  onFocus.mockClear();
  onBlur.mockClear();
  await focusOn(target());
  expect(marks()).toBeGreaterThan(0);
  await focusOn(screen.getByText('after'));
  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(marks()).toBe(0);
}

describe('a control that is disabled while its list is open', () => {
  it.each(table)('$name, $source: the browser keeps the focus, and the blur comes later', async (row) => {
    const setLocked = await setup(row, row.source);
    setLocked(true);
    await settle();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    await focusOn(screen.getByText('after'));
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(table)('$name, $source: the browser drops the focus and sends no event', async (row) => {
    const setLocked = await setup(row, row.source);
    setLocked(true);
    loseFocusUnheard();
    await settle();
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(rows)('$name: the browser sends the blur before the control knows its fieldset is disabled', async (row) => {
    const ui = (isLocked: boolean): ReactElement => (
      <>
        {tree(row, 'fieldset', isLocked, 'disabled')}
        <BlurInCommit when={isLocked} />
      </>
    );
    const { rerender } = render(ui(false));
    await userEvent.setup().click(target());
    await userEvent.setup().keyboard('{ArrowDown}');
    onOpenChange.mockClear();
    rerender(ui(true));
    await settle();
    expectLeftOnce();
    rerender(ui(false));
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(sources)('Select with the focus in its search, disabled by its %s', async (source) => {
    const setLocked = await setup(searchable, source);
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Search' }));
    setLocked(true);
    await settle();
    // The trigger told its blur when the search took the focus.
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(['own prop', 'FormField'] as const)(
    'Select with the focus in its search, read-only by its %s: the trigger takes the focus',
    async (source) => {
      const setLocked = await setup(searchable, source, 'readOnly');
      setLocked(true);
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(document.activeElement).toBe(target());
      expect(field().hasAttribute('data-touched')).toBe(false);
      expect(marks()).toBeGreaterThan(0);
      // The visit goes on, and its end is told on the trigger.
      onBlur.mockClear();
      await focusOn(screen.getByText('after'));
      expectLeftOnce();
    },
  );
});
