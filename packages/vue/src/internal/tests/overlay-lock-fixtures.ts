import { PointerEventsCheckLevel, userEvent, type UserEvent } from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref, shallowRef, watch, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, vi, type Mock } from 'vitest';
import { AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteRoot } from '../../autocomplete';
import { ChipList } from '../../chip-list';
import { DatePickerRoot, DateRangePickerRoot } from '../../date-picker';
import { FormField } from '../../form-field';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from '../../select';
import { TimePickerRoot } from '../../time-picker';
import { TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger } from '../../tooltip';
import { blurToPage, settle } from './lose-focus';
import { mountView, pick } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

/** What each test file of the lock cases needs before and after a test. */
export function stubLockEnvironment(): void {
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
}

/** A user whose clicks skip the check of `pointer-events`, which reads the style of every parent and is slow. */
export const newUser = (): UserEvent => userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });

type Facts = Readonly<Record<string, unknown>>;

/** What locks the overlay. Each member holds the props of one place while the lock is on. */
export interface Lock {
  readonly lock: string;
  readonly own?: Facts;
  readonly field?: Facts;
  readonly fieldset?: boolean;
  /** The FormField around the input, or the Chip list that hosts it. */
  readonly inner?: Facts;
  readonly provider?: Facts;
  /** The content of the tooltip has no text. */
  readonly isEmpty?: boolean;
}

/** One overlay of the table. */
export interface Overlay {
  readonly name: string;
  readonly locks: readonly Lock[];
  /** Renders the overlay; `lock` is given while it is on. */
  readonly view: (props: Facts, row: Lock, lock: Lock | undefined) => VNode;
  readonly isShown: () => boolean;
  /** How the user opens it. */
  readonly ways: readonly { readonly way: string; readonly act: (user: UserEvent) => Promise<void> }[];
}

/** The lock that every overlay has. */
export const DISABLED: Lock = { lock: 'disabled by itself', own: { disabled: true } };
const COMMON: readonly Lock[] = [
  DISABLED,
  { lock: 'read-only by itself', own: { readonly: true } },
  { lock: 'disabled by its FormField', field: { disabled: true } },
  { lock: 'read-only by its FormField', field: { readonly: true } },
  { lock: 'disabled by its fieldset', fieldset: true },
];

// By selector: a query by role reads the style of every element, which is slow beside an open calendar.
const button = (): HTMLElement => pick(document.body, 'button[data-part="trigger"], [class*="__trigger"]');
const combobox = (): HTMLElement => pick(document.body, '[role="combobox"]');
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

const hasListbox = (): boolean => document.querySelector('[role="listbox"]') !== null;
const firstSegment = (): HTMLElement => pick(document.body, '[role="spinbutton"]');
const dateOverlay = (name: string, component: unknown): Overlay => ({
  name,
  locks: COMMON,
  view: (props) => h(component as Component, { 'aria-label': 'When', locale: 'en-US', ...props }),
  isShown: () => document.querySelector('.cck-date-picker__content') !== null,
  ways: [byClick(button), byKeys('{Alt>}{ArrowDown}{/Alt}', firstSegment)],
});
const selectOverlay = (name: string, as: 'button' | 'div'): Overlay => ({
  name,
  locks: COMMON,
  view: (props) =>
    h(SelectRoot as Component, props, () => [
      h(SelectTrigger, { as, 'aria-label': 'Dish' }, () => h(SelectValue, { placeholder: 'Pick' })),
      h(SelectContent, null, () => h(SelectItem as Component, { value: 'a' }, () => 'Apple')),
    ]),
  isShown: hasListbox,
  ways: [byClick(combobox), byKeys('{ArrowDown}', combobox), byKeys('a', combobox)],
});

/** The overlays with their locks. */
export const overlays: readonly Overlay[] = [
  selectOverlay('Select', 'button'),
  selectOverlay('Select with a div as its trigger', 'div'),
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
    locks: [
      DISABLED,
      { lock: 'disabled by its provider', provider: { disabled: true } },
      { lock: 'without a text', isEmpty: true },
    ],
    view: (props, _row, lock) =>
      h(TooltipProvider, { ...lock?.provider }, () =>
        h(TooltipRoot, props, () => [
          h(TooltipTrigger, { 'aria-label': 'Copy link' }, () => 'Copy'),
          h(TooltipContent, null, () => (lock?.isEmpty === true ? null : 'Copy the link')),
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

/** One overlay with one of its locks. */
export interface Case extends Lock {
  readonly name: string;
  readonly overlay: Overlay;
}

/** Every overlay with each of its locks. */
export const table: readonly Case[] = overlays.flatMap((overlay) =>
  overlay.locks.map((lock) => ({ ...lock, name: overlay.name, overlay })),
);
const isList = ({ name }: Case): boolean => /^(Select|Autocomplete)/.test(name);
/** The Select and the Autocomplete. */
export const lists: readonly Case[] = table.filter(isList);
/** The pickers and the Tooltip. */
export const pickers: readonly Case[] = table.filter((row) => !isList(row));
/** Each overlay with one lock, for a case that is the same with every lock. */
export const withOneLock = (cases: readonly Case[]): readonly Case[] =>
  cases.filter((row, index) => cases.findIndex(({ name }) => name === row.name) === index);

/**
 * What the parent does with a report: takes it over, ignores it, always answers `true`, answers `true` to a close only,
 * or takes it over and passes `true` again in a watcher, before or after its render.
 */
type Answer =
  | 'takes it'
  | 'ignores it'
  | 'answers true'
  | 'answers true to a close'
  | 'opens it again'
  | 'opens it again after the render';

/** How {@link setup} starts and what its parent does. */
export interface Options {
  /** The bound `open` at the start; the parent does not bind it when this is not given. */
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly isLocked?: boolean;
  readonly answer?: Answer;
  /** The browser takes the focus while the lock is rendered, as Chromium does. */
  readonly hasBlurInRender?: boolean;
}

/** What the parent passes next. */
interface Next {
  readonly open?: boolean;
  readonly locked?: boolean;
}

/** What a test does with the mounted overlay. */
export interface Mounted {
  readonly reports: boolean[];
  /** Called with each value event. */
  readonly onValue: Mock;
  /** The `open` that the parent holds now. */
  readonly held: () => boolean | undefined;
  /** Changes the lock and the `open` of the parent in one render. */
  readonly set: (next: Next) => Promise<void>;
}

/** Mounts the overlay in a FormField in a fieldset, beside a button. */
export async function setup(
  overlay: Overlay,
  row: Lock,
  { isLocked = false, answer = 'takes it', hasBlurInRender = false, ...start }: Options,
): Promise<Mounted> {
  const open = shallowRef(start.open);
  const locked = ref(isLocked);
  const reports: boolean[] = [];
  const onValue = vi.fn();
  const onOpen = (next: boolean): void => {
    reports.push(next);
    if (answer === 'ignores it' || start.open === undefined) return;
    if (answer === 'answers true to a close' && next) return;
    open.value = answer.startsWith('answers true') ? true : next;
  };
  if (answer.startsWith('opens it again')) {
    const flush = answer === 'opens it again' ? 'pre' : 'post';
    watch(
      open,
      (isOpen) => {
        if (isOpen === false) open.value = true;
      },
      { flush },
    );
  }
  let wasLocked = isLocked;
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
      h('i', {
        onVnodeBeforeUpdate: () => {
          if (hasBlurInRender && locked.value && !wasLocked) blurToPage();
          wasLocked = locked.value;
        },
      }),
    ];
  });
  const set = async (next: Next): Promise<void> => {
    if (next.open !== undefined) open.value = next.open;
    if (next.locked !== undefined) locked.value = next.locked;
    await settle();
  };
  await settle();
  return { reports, onValue, held: () => open.value, set };
}
