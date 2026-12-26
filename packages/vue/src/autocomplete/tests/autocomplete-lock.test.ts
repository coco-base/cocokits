// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref, shallowRef, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChipList } from '../../chip-list';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { AutocompleteContent } from '../index';
import {
  autocompleteParts,
  fruits,
  input,
  mountView,
  ObjectInput,
  ObjectRoot,
  settle,
  stubOverlayBrowser,
} from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Facts = Readonly<Record<string, boolean>>;

interface LockRow {
  readonly name: string;
  readonly own?: Facts;
  readonly field?: Facts;
  /** A FormField inside the Root, around the input only. */
  readonly inputField?: Facts;
  /** A Chip list inside the Root, which hosts the input. */
  readonly chipList?: Facts;
  readonly fieldset?: boolean;
}

const LOCKS: readonly LockRow[] = [
  { name: 'read-only by itself', own: { readonly: true } },
  { name: 'disabled by itself', own: { disabled: true } },
  { name: 'read-only by its FormField', field: { readonly: true } },
  { name: 'disabled by its FormField', field: { disabled: true } },
  { name: 'read-only by a FormField around the input', inputField: { readonly: true } },
  { name: 'disabled by a FormField around the input', inputField: { disabled: true } },
  { name: 'read-only by its Chip list', chipList: { readonly: true } },
  { name: 'disabled by its Chip list', chipList: { disabled: true } },
  { name: 'disabled by its fieldset', fieldset: true },
];

const list = (): HTMLElement | null => screen.queryByRole('listbox');
const setup = (): ReturnType<typeof userEvent.setup> => userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

/** The parts in the Root; the row says what stands around the input, and `locked` whether its lock is on. */
function parts(row: LockRow, locked: boolean): VNode[] {
  const content = (): VNode => h(AutocompleteContent, null, fruits);
  if (row.chipList) return [h(ChipList, { 'aria-label': 'Fruit', ...(locked ? row.chipList : {}) }), content()];
  if (row.inputField) {
    const inner = (): VNode => h(ObjectInput, { 'aria-label': 'Fruit' });
    return [h(FormField, locked ? row.inputField : {}, inner), content()];
  }
  return autocompleteParts();
}

/** An Autocomplete whose lock the test turns on and off; `props` are read again on each render. */
function mountLocked(row: LockRow, props: () => Record<string, unknown> = () => ({}), startLocked = false) {
  const locked = shallowRef(startLocked);
  const root = (): VNode =>
    h(ObjectRoot, { ...(locked.value ? row.own : {}), ...props() }, () => parts(row, locked.value));
  mountView(() =>
    h('fieldset', { disabled: locked.value && row.fieldset === true }, [
      row.field ? h(FormField, locked.value ? row.field : {}, root) : root(),
    ]),
  );
  return async (next: boolean): Promise<void> => {
    locked.value = next;
    await settle();
  };
}

const openByUser = [
  {
    way: 'a press on the input',
    act: async (user: ReturnType<typeof setup>) => {
      await user.click(input());
    },
  },
  {
    way: 'ArrowDown',
    act: async (user: ReturnType<typeof setup>) => {
      input().focus();
      await user.keyboard('{ArrowDown}');
    },
  },
  {
    way: 'a typed character',
    act: async (user: ReturnType<typeof setup>) => {
      input().focus();
      await user.keyboard('a');
    },
  },
];

describe.each(LOCKS)('Autocomplete after a close by a lock: $name', (lock) => {
  it('stays closed when the lock goes away, and emits nothing', async () => {
    const user = setup();
    const onOpen = vi.fn();
    const set = mountLocked(lock, () => ({ 'onUpdate:open': onOpen }));
    await user.click(input());
    await settle();
    expect(list()).not.toBeNull();
    onOpen.mockClear();
    await set(true);
    expect(list()).toBeNull();
    await set(false);
    expect(list()).toBeNull();
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it.each(openByUser)('opens again on $way and emits true once', async ({ act }) => {
    const user = setup();
    const onOpen = vi.fn();
    const set = mountLocked(lock, () => ({ 'onUpdate:open': onOpen }));
    await user.click(input());
    await settle();
    expect(list()).not.toBeNull();
    await set(true);
    await set(false);
    onOpen.mockClear();
    await act(user);
    await settle();
    expect(list()).not.toBeNull();
    expect(onOpen.mock.calls).toEqual([[true]]);
    await user.keyboard('{Escape}');
    await settle();
    expect(list()).toBeNull();
    expect(onOpen.mock.calls).toEqual([[true], [false]]);
  });

  it('opens again for a bound open that still says true, without an emit', async () => {
    const onOpen = vi.fn();
    const set = mountLocked(lock, () => ({ open: true, 'onUpdate:open': onOpen }));
    await settle();
    expect(list()).not.toBeNull();
    await set(true);
    expect(list()).toBeNull();
    await set(false);
    expect(list()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  // Without a listener, a bound open of false is only the start value: the opening by the user is local state.
  it('stays closed with an open of false and no listener, until the parent sets it to true', async () => {
    const user = setup();
    const open = ref(false);
    const set = mountLocked(lock, () => ({ open: open.value }));
    await user.click(input());
    await settle();
    expect(list()).not.toBeNull();
    await set(true);
    await set(false);
    expect(list()).toBeNull();
    open.value = true;
    await settle();
    expect(list()).not.toBeNull();
  });

  it('shows nothing for defaultOpen and emits nothing, also after the lock goes away', async () => {
    const onOpen = vi.fn();
    const set = mountLocked(lock, () => ({ defaultOpen: true, 'onUpdate:open': onOpen }), true);
    await settle();
    expect(list()).toBeNull();
    await set(false);
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });
});

it('follows the lock of a Chip list in a FormField with a hint, without a Vue warning', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const user = setup();
  const readonly = ref(false);
  mountView(() =>
    h(ObjectRoot, null, () => [
      h(
        FormField,
        { readonly: readonly.value },
        {
          default: () => h(ChipList, { 'aria-label': 'Fruit' }),
          hint: () => h(Hint, null, () => (readonly.value ? 'Locked' : 'Pick a fruit')),
        },
      ),
      h(AutocompleteContent, null, fruits),
    ]),
  );
  await user.click(input());
  await settle();
  expect(list()).not.toBeNull();
  readonly.value = true;
  await settle();
  expect(list()).toBeNull();
  readonly.value = false;
  await settle();
  expect(list()).toBeNull();
  expect(warn).not.toHaveBeenCalled();
});
