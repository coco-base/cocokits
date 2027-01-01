// @vitest-environment jsdom
import { userEvent, type UserEvent } from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, shallowRef, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteRoot } from '../../autocomplete';
import { ChipList } from '../../chip-list';
import { DatePickerRoot, DateRangePickerRoot } from '../../date-picker';
import { FormField } from '../../form-field';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from '../../select';
import { TimePickerRoot } from '../../time-picker';
import { TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger } from '../../tooltip';
import { settle } from './lose-focus';
import { mountView, pick } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

beforeEach(() => {
  stubOverlayBrowser();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  // A Time picker without an option logs an error.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Facts = Readonly<Record<string, unknown>>;

/** What locks the overlay. Each member holds the props of one place while the lock is on. */
interface Lock {
  readonly lock: string;
  readonly own?: Facts;
  readonly field?: Facts;
  readonly fieldset?: boolean;
  /** The FormField around the input, or the Chip list that hosts it. */
  readonly inner?: Facts;
  readonly provider?: Facts;
}

interface Overlay {
  readonly name: string;
  readonly locks: readonly Lock[];
  /** Renders the overlay; `lock` is given while it is on. */
  readonly view: (props: Facts, row: Lock, lock: Lock | undefined) => VNode;
  readonly isShown: () => boolean;
  readonly ways: readonly { readonly way: string; readonly act: (user: UserEvent) => Promise<void> }[];
}

const DISABLED: Lock = { lock: 'disabled by itself', own: { disabled: true } };
const COMMON: readonly Lock[] = [
  DISABLED,
  { lock: 'read-only by itself', own: { readonly: true } },
  { lock: 'disabled by its FormField', field: { disabled: true } },
  { lock: 'read-only by its FormField', field: { readonly: true } },
  { lock: 'disabled by its fieldset', fieldset: true },
];

const button = (): HTMLElement => pick(document.body, 'button[data-part="trigger"], [class*="__trigger"]');
const combobox = (): HTMLElement => screen.getByRole('combobox');
const byClick = (target: () => HTMLElement) => ({
  way: 'a press',
  act: (user: UserEvent): Promise<void> => user.click(target()),
});
const byKeys = (keys: string, target: () => HTMLElement) => ({
  way: keys,
  act: async (user: UserEvent): Promise<void> => {
    target().focus();
    await user.keyboard(keys);
  },
});

const hasListbox = (): boolean => screen.queryByRole('listbox') !== null;
const firstSegment = (): HTMLElement => pick(document.body, '[role="spinbutton"]');
const dateOverlay = (name: string, component: unknown): Overlay => ({
  name,
  locks: COMMON,
  view: (props) => h(component as Component, { 'aria-label': 'When', locale: 'en-US', ...props }),
  isShown: () => document.querySelector('.cck-date-picker__content') !== null,
  ways: [byClick(button), byKeys('{Alt>}{ArrowDown}{/Alt}', firstSegment)],
});

const overlays: readonly Overlay[] = [
  {
    name: 'Select',
    locks: COMMON,
    view: (props) =>
      h(SelectRoot as Component, props, () => [
        h(SelectTrigger, { 'aria-label': 'Dish' }, () => h(SelectValue, { placeholder: 'Pick' })),
        h(SelectContent, null, () => h(SelectItem as Component, { value: 'a' }, () => 'Apple')),
      ]),
    isShown: hasListbox,
    ways: [byClick(combobox), byKeys('{ArrowDown}', combobox), byKeys('a', combobox)],
  },
  {
    name: 'Autocomplete',
    locks: [
      ...COMMON,
      { lock: 'disabled by a FormField around the input', inner: { disabled: true } },
      { lock: 'read-only by a FormField around the input', inner: { readonly: true } },
      { lock: 'disabled by its Chip list', inner: { disabled: true } },
      { lock: 'read-only by its Chip list', inner: { readonly: true } },
    ],
    view: (props, row, lock) => {
      const named = { 'aria-label': 'Fruit' };
      const control = (): VNode => {
        if (!row.inner) return h(AutocompleteInput as Component, named);
        if (row.lock.endsWith('Chip list')) return h(ChipList as Component, { ...named, ...lock?.inner });
        return h(FormField, { ...lock?.inner }, () => h(AutocompleteInput as Component, named));
      };
      return h(AutocompleteRoot as Component, props, () => [
        control(),
        h(AutocompleteContent, null, () => h(AutocompleteItem as Component, { value: 'a' }, () => 'Apple')),
      ]);
    },
    isShown: hasListbox,
    ways: [byClick(combobox), byKeys('{ArrowDown}', combobox), byKeys('a', combobox)],
  },
  dateOverlay('DatePicker', DatePickerRoot),
  dateOverlay('DateRangePicker', DateRangePickerRoot),
  {
    name: 'TimePicker',
    locks: [...COMMON, { lock: 'without an option', own: { options: [] } }],
    view: (props) =>
      h(TimePickerRoot, {
        'aria-label': 'Start',
        locale: 'en-US',
        options: [{ value: '14:00', label: 'Afternoon' }],
        ...props,
      }),
    isShown: hasListbox,
    ways: [byClick(button), byKeys('{ArrowDown}', button), byKeys('{Alt>}{ArrowDown}{/Alt}', firstSegment)],
  },
  {
    name: 'Tooltip',
    locks: [DISABLED, { lock: 'disabled by its provider', provider: { disabled: true } }],
    view: (props, _row, lock) =>
      h(TooltipProvider, { ...lock?.provider }, () =>
        h(TooltipRoot, props, () => [
          h(TooltipTrigger, { 'aria-label': 'Copy link' }, () => 'Copy'),
          h(TooltipContent, null, () => 'Copy the link'),
        ]),
      ),
    isShown: () => document.querySelector('.cck-tooltip__content') !== null,
    ways: [
      {
        way: 'Tab to the trigger',
        act: async (user) => {
          screen.getByText('before').focus();
          await user.tab();
        },
      },
    ],
  },
];

const table = overlays.flatMap((overlay) => overlay.locks.map((lock) => ({ ...lock, name: overlay.name, overlay })));

/** What the parent does with a report: takes it over, ignores it, or always answers `true`. */
type Answer = 'takes it' | 'ignores it' | 'answers true';

interface Options {
  /** The bound `open` at the start; the parent does not bind it when this is not given. */
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly isLocked?: boolean;
  readonly answer?: Answer;
}

/** Mounts the overlay in a FormField in a fieldset, beside a button. */
function setup(overlay: Overlay, row: Lock, { isLocked = false, answer = 'takes it', ...start }: Options) {
  const open = shallowRef(start.open);
  const locked = ref(isLocked);
  const reports: boolean[] = [];
  const onValue = vi.fn();
  const onOpen = (next: boolean): void => {
    reports.push(next);
    if (answer !== 'ignores it' && start.open !== undefined) open.value = answer === 'takes it' ? next : true;
  };
  mountView(() => {
    const lock = locked.value ? row : undefined;
    const props = {
      ...lock?.own,
      ...(start.defaultOpen && { defaultOpen: true }),
      ...(start.open !== undefined && { open: open.value }),
      'onUpdate:open': onOpen,
      // A tooltip has no value.
      ...(overlay.name !== 'Tooltip' && { 'onUpdate:modelValue': onValue }),
    };
    return [
      h('button', { type: 'button' }, 'before'),
      h('fieldset', { disabled: lock?.fieldset === true }, [
        h(FormField, { ...lock?.field }, () => overlay.view(props, row, lock)),
      ]),
    ];
  });
  const set = async (next: { readonly open?: boolean; readonly locked?: boolean }): Promise<void> => {
    if (next.open !== undefined) open.value = next.open;
    if (next.locked !== undefined) locked.value = next.locked;
    await settle();
  };
  return { reports, onValue, held: () => open.value, set };
}

describe.each(table)('$name that is $lock', ({ overlay, ...lock }) => {
  const { isShown } = overlay;

  it('reports the close once to a two-way bound open and no value, and stays closed after the lock', async () => {
    const { reports, onValue, held, set } = setup(overlay, lock, { open: true });
    await settle();
    expect(isShown()).toBe(true);
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(held()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(onValue).not.toHaveBeenCalled();
  });

  it('reports the close once without a bound open, and the user opens it again after the lock', async () => {
    const user = userEvent.setup();
    const { reports, set } = setup(overlay, lock, {});
    await overlay.ways[0]?.act(user);
    await settle();
    expect(isShown()).toBe(true);
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([true, false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    await overlay.ways[0]?.act(user);
    await settle();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true, false, true]);
  });

  it('stays closed for a parent that still says true, until the parent passes a changed value', async () => {
    const { reports, set } = setup(overlay, lock, { open: true, answer: 'ignores it' });
    await settle();
    await set({ locked: true });
    expect(isShown()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await set({ open: false });
    await set({ open: true });
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
  });

  it.each([{ open: true }, { defaultOpen: true }])('reports nothing for %o in the first render', async (start) => {
    const { reports, set } = setup(overlay, lock, { ...start, isLocked: true });
    await settle();
    expect(isShown()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('reports one false for a parent that opens it during the lock', async () => {
    const { reports, held, set } = setup(overlay, lock, { open: false, isLocked: true });
    await settle();
    await set({ open: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(held()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });
});

describe.each(overlays)('$name and its lock', (overlay) => {
  const { isShown, ways } = overlay;

  it('reports one false to a parent that always answers true', async () => {
    const { reports, set } = setup(overlay, DISABLED, { open: true, answer: 'answers true' });
    await settle();
    await set({ locked: true });
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('reports one false to a parent that opens it during the lock and always answers true', async () => {
    const { reports, set } = setup(overlay, DISABLED, { open: false, answer: 'answers true', isLocked: true });
    await settle();
    await set({ open: true });
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
  });

  it('reports nothing when it was closed already, bound or not', async () => {
    for (const start of [{ open: false }, {}]) {
      const { reports, set } = setup(overlay, DISABLED, start);
      await settle();
      await set({ locked: true });
      expect(reports).toEqual([]);
      cleanup();
    }
  });

  it('reports nothing when the parent closes it in the same render', async () => {
    const { reports, set } = setup(overlay, DISABLED, { open: true });
    await settle();
    await set({ locked: true, open: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('reports one false when the parent opens and locks it in the same render', async () => {
    const { reports, set } = setup(overlay, DISABLED, { open: false });
    await settle();
    await set({ locked: true, open: true });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('refuses an opening by the user during the lock without a report', async () => {
    const user = userEvent.setup();
    const { reports, set } = setup(overlay, DISABLED, {});
    await set({ locked: true });
    for (const { act } of ways) await act(user);
    await settle();
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it.each(ways)('opens again after the lock on $way, and a close by the user is reported', async ({ act }) => {
    const user = userEvent.setup();
    const { reports, set } = setup(overlay, DISABLED, { defaultOpen: true });
    await settle();
    await set({ locked: true });
    await set({ locked: false });
    await nextTick();
    reports.length = 0;
    await act(user);
    await settle();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    await user.keyboard('{Escape}');
    await settle();
    expect(isShown()).toBe(false);
    expect(reports).toEqual([true, false]);
  });
});
