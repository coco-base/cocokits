// @vitest-environment jsdom
import { userEvent } from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteRoot } from '../../autocomplete';
import {
  SelectContent,
  SelectHeader,
  SelectItem,
  SelectRoot,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from '../../select';
import { sources, tree, type ControlProps, type Source } from './disabled-control-rows';
import { blurToPage, loseFocusUnheard, nextTask, settle } from './lose-focus';
import { mountView, pick } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

const onBlur = vi.fn();
const onOpen = vi.fn();
const onValue = vi.fn();

beforeEach(() => {
  stubOverlayBrowser();
  for (const listener of [onBlur, onOpen, onValue]) listener.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface ListRow {
  readonly name: string;
  readonly control: (props: ControlProps) => VNode;
}

const reports = { 'onUpdate:open': onOpen, 'onUpdate:modelValue': onValue };

const select = (props: ControlProps, hasSearch: boolean): VNode =>
  h(SelectRoot as Component, { ...props, ...reports, filter: hasSearch, onBlur }, () => [
    h(SelectTrigger, { 'data-testid': 'target' }, () => h(SelectValue, { placeholder: 'Pick' })),
    h(SelectContent, null, () => [
      ...(hasSearch ? [h(SelectHeader, null, () => h(SelectSearch))] : []),
      h(SelectItem as Component, { value: 'a' }, () => 'A'),
    ]),
  ]);

/** The lists that open while the focus stays on the control. */
const rows: readonly ListRow[] = [
  { name: 'Select', control: (props) => select(props, false) },
  {
    name: 'Autocomplete',
    control: (props) =>
      h(AutocompleteRoot as Component, { ...props, ...reports }, () => [
        h(AutocompleteInput as Component, { 'data-testid': 'target', onBlur }),
        h(AutocompleteContent, null, () => h(AutocompleteItem as Component, { value: 'a' }, () => 'A')),
      ]),
  },
];
const table = rows.flatMap((row) => sources.map((source) => ({ ...row, source })));
const searchable: ListRow = { name: 'Select with a search', control: (props) => select(props, true) };

const field = (): HTMLElement => screen.getByTestId('field');
const fieldset = (): HTMLFieldSetElement => pick(document.body, 'fieldset') as HTMLFieldSetElement;
const target = (): HTMLElement => screen.getByTestId('target');
const marks = (): number => document.querySelectorAll('[data-focused]').length;
const focusOn = async (element: HTMLElement): Promise<void> => {
  element.focus();
  await settle();
};

/** Opens the list with a click and returns the setter of the lock. */
async function setup(
  row: ListRow,
  source: Source,
  lock: 'disabled' | 'readonly' = 'disabled',
): Promise<(isLocked: boolean) => void> {
  const isLocked = ref(false);
  mountView(() => tree(row.control, source, isLocked.value, {}, lock));
  await settle();
  const user = userEvent.setup();
  await user.click(target());
  await settle();
  expect(screen.queryByRole('listbox')).not.toBeNull();
  // The key highlights the option, which a leave with Tab would choose.
  await user.keyboard('{ArrowDown}');
  await settle();
  onOpen.mockClear();
  return (next) => {
    isLocked.value = next;
  };
}

function expectLeftOnce(): void {
  expect(screen.queryByRole('listbox')).toBeNull();
  // The lock reports the close, and the blur that it causes does not report it again.
  expect(onOpen.mock.calls).toEqual([[false]]);
  expect(onValue).not.toHaveBeenCalled();
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(field().hasAttribute('data-touched')).toBe(true);
  expect(marks()).toBe(0);
}

/** A new visit reports one blur, and its focus shows. */
async function expectNextVisit(): Promise<void> {
  onBlur.mockClear();
  await focusOn(target());
  expect(marks()).toBeGreaterThan(0);
  await focusOn(screen.getByText('after'));
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(marks()).toBe(0);
}

describe('a control that is disabled while its list is open', () => {
  it.each(table)('$name, $source: the browser drops the focus after the render and sends the blur', async (row) => {
    const setLocked = await setup(row, row.source);
    setLocked(true);
    await nextTask();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(marks()).toBe(0);
    expect(onBlur).not.toHaveBeenCalled();
    blurToPage();
    await settle();
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(table)('$name, $source: the browser drops the focus and sends no event', async (row) => {
    const setLocked = await setup(row, row.source);
    setLocked(true);
    await nextTask();
    loseFocusUnheard();
    await settle();
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(rows)('$name: the browser sends the blur before the control knows its fieldset is disabled', async (row) => {
    const setLocked = await setup(row, 'fieldset');
    fieldset().disabled = true;
    blurToPage();
    setLocked(true);
    await settle();
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(rows)('$name: a fieldset takes the focus and is enabled again in the same tick', async (row) => {
    await setup(row, 'fieldset');
    fieldset().disabled = true;
    blurToPage();
    fieldset().disabled = false;
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(sources)('Select with the focus in its search, disabled by its %s', async (source) => {
    const setLocked = await setup(searchable, source);
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Search' }));
    setLocked(true);
    await settle();
    expectLeftOnce();
    setLocked(false);
    await settle();
    expectLeftOnce();
    await expectNextVisit();
  });

  it.each(['own prop', 'FormField'] as const)(
    'Select with the focus in its search, read-only by its %s: the trigger takes the focus',
    async (source) => {
      const setLocked = await setup(searchable, source, 'readonly');
      setLocked(true);
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(onOpen.mock.calls).toEqual([[false]]);
      expect(document.activeElement).toBe(target());
      expect(onBlur).not.toHaveBeenCalled();
      expect(field().hasAttribute('data-touched')).toBe(false);
      expect(marks()).toBeGreaterThan(0);
    },
  );
});
