// @vitest-environment jsdom
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { cleanup, render, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { FormField } from '../../form-field';
import { mountView, pick, view } from '../../internal/tests/mount-helpers';
import { activeText, picker, root, segment, stubTopLayer, trigger } from './fixtures';
import { at } from './harness';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Facts = Readonly<Record<string, boolean>>;

interface LockRow {
  readonly name: string;
  readonly own?: Facts;
  readonly field?: Facts;
  readonly fieldset?: boolean;
}

interface BoundRow {
  readonly name: string;
  readonly listens: boolean;
  /** The bound `open` before, during and after the lock; `'again'` is `false` and then `true`. */
  readonly opens: readonly [boolean | undefined, boolean | 'again' | undefined, boolean | undefined];
  readonly result: boolean;
}

const LOCKS: readonly LockRow[] = [
  { name: 'read-only by itself', own: { readonly: true } },
  { name: 'disabled by itself', own: { disabled: true } },
  { name: 'read-only by its FormField', field: { readonly: true } },
  { name: 'disabled by its FormField', field: { disabled: true } },
  { name: 'disabled by its fieldset', fieldset: true },
];

const READ_ONLY = LOCKS.filter(({ name }) => name.startsWith('read-only'));

const list = (): HTMLElement | null => screen.queryByRole('listbox');

/** Lets the observer of the fieldset and the renders after it run. */
const settle = async (): Promise<void> => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

/** A picker in a FormField and a fieldset whose lock the test sets; `props` are read again on each render. */
function mountLocked(props: () => Record<string, unknown>, initial: LockRow | null = null) {
  const lock = shallowRef<LockRow | null>(initial);
  mountView(() =>
    h('fieldset', { disabled: lock.value?.fieldset ?? false }, [
      h(FormField, { ...lock.value?.field }, () =>
        picker({ defaultValue: at(10, 0), min: '09:00', max: '11:00', ...lock.value?.own, ...props() }),
      ),
    ]),
  );
  return async (next: LockRow | null): Promise<void> => {
    lock.value = next;
    await settle();
    // The lock really arrived, or went away.
    expect(trigger().disabled).toBe(next !== null);
  };
}

const openByUser: readonly { readonly way: string; readonly act: (user: UserEvent) => Promise<void> }[] = [
  { way: 'a press on the trigger', act: (user) => user.click(trigger()) },
  {
    way: 'ArrowDown on the trigger',
    act: async (user) => {
      trigger().focus();
      await user.keyboard('{ArrowDown}');
    },
  },
  {
    way: 'Alt+ArrowDown on a segment',
    act: async (user) => {
      segment('hour').focus();
      await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    },
  },
];

describe.each(LOCKS)('TimePicker after a close by a lock: $name', (lock) => {
  it('reports no close, and stays closed when the lock goes away', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    expect(onOpen.mock.calls).toEqual([[true]]);
    onOpen.mockClear();
    await set(lock);
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    await set(null);
    expect(list()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it.each(openByUser)('opens again on $way and emits true once', async ({ act }) => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    await set(lock);
    await set(null);
    expect(list()).toBeNull();
    onOpen.mockClear();
    await act(user);
    await settle();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:00 AM');
    expect(onOpen.mock.calls).toEqual([[true]]);
    await user.keyboard('{Escape}');
    await settle();
    expect(list()).toBeNull();
    expect(onOpen.mock.calls).toEqual([[true], [false]]);
  });

  // The bound `open` that counts is the one at the end of the lock.
  it.each<BoundRow>([
    { name: ':open="undefined"', listens: false, opens: [undefined, undefined, undefined], result: false },
    { name: ':open="false"', listens: false, opens: [false, false, false], result: false },
    { name: ':open="true"', listens: false, opens: [true, true, true], result: true },
    { name: 'an open that stays true', listens: true, opens: [true, true, true], result: true },
    { name: 'an open that goes to false during the lock', listens: true, opens: [true, false, false], result: false },
    { name: 'an open that goes to false after the lock', listens: true, opens: [true, true, false], result: false },
    { name: 'an open that comes back during the lock', listens: true, opens: [true, 'again', true], result: true },
    { name: 'an open that comes back after the lock', listens: true, opens: [true, false, true], result: true },
  ])('with $name is open afterwards: $result, and the next change by the user works', async (row) => {
    const user = userEvent.setup();
    const [before, during, after] = row.opens;
    const open = shallowRef<unknown>(before);
    const onOpen = vi.fn();
    const listener = row.listens ? { 'onUpdate:open': onOpen } : {};
    const set = mountLocked(() => ({ open: open.value, ...listener }));
    await settle();
    if (before !== true) await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    await set(lock);
    expect(list()).toBeNull();
    open.value = during === 'again' ? false : during;
    await settle();
    if (during === 'again') open.value = true;
    await settle();
    expect(list()).toBeNull();
    await set(null);
    open.value = after;
    await settle();
    expect(list() !== null).toBe(row.result);
    if (row.result) expect(activeText()).toBe('10:00 AM');
    expect(onOpen).not.toHaveBeenCalled();
    trigger().focus();
    await user.keyboard(row.result ? '{Escape}' : '{ArrowDown}');
    await settle();
    if (row.listens) expect(onOpen.mock.calls).toEqual([[!row.result]]);
    else expect(list() !== null).toBe(!row.result);
  });

  it('reports nothing for a defaultOpen that starts locked, and stays closed after the lock', async () => {
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ defaultOpen: true, 'onUpdate:open': onOpen }), lock);
    await settle();
    expect(list()).toBeNull();
    await set(null);
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'the selected option', value: at(10, 0), active: '10:00 AM' },
    { name: 'the first option for an empty value', value: null, active: '9:00 AM' },
  ])('starts locked with open: opens at the end of the lock, highlights $name and reports nothing', async (row) => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ open: true, defaultValue: row.value, 'onUpdate:open': onOpen }), lock);
    await settle();
    expect(list()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-activedescendant')).toBeNull();
    await set(null);
    expect(list()).not.toBeNull();
    expect(activeText()).toBe(row.active);
    expect(onOpen).not.toHaveBeenCalled();
    trigger().focus();
    await user.keyboard('{Escape}');
    expect(onOpen.mock.calls).toEqual([[false]]);
  });

  it('reports nothing for an open from code while locked, and never shows the list', async () => {
    const open = shallowRef(false);
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ open: open.value, 'onUpdate:open': onOpen }), lock);
    await settle();
    open.value = true;
    await settle();
    expect(list()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(onOpen).not.toHaveBeenCalled();
    await set(null);
    expect(list()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });
});

describe('TimePicker in a shadow root', () => {
  it.each(READ_ONLY)('keeps the focus when it becomes $name while open', async (row) => {
    const host = document.createElement('div');
    const container = document.createElement('div');
    document.body.append(host);
    host.attachShadow({ mode: 'open' }).append(container);
    const lock = shallowRef<LockRow>({ name: 'none' });
    const onBlur = vi.fn();
    render(
      view(() => h(FormField, { ...lock.value.field }, () => picker({ ...lock.value.own, onBlur }))),
      { container },
    );
    const button = pick(container, '.cck-time-picker__trigger');
    button.focus();
    button.click();
    await settle();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    lock.value = row;
    await settle();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(deepActiveElement(document)).toBe(pick(container, '[data-type="hour"]'));
    expect(onBlur).not.toHaveBeenCalled();
    expect(pick(container, '.cck-time-picker').hasAttribute('data-touched')).toBe(false);
  });
});

describe('TimePicker without an option', () => {
  const AFTERNOON = [{ value: '14:00', label: 'Afternoon' }];
  /** An option whose value is no time is dropped. */
  const NO_TIME = [{ value: 'noon', label: 'Noon' }];

  /** A picker with no option until the test gives it one. */
  const mountEmpty = (open: Record<string, unknown>) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const props = shallowRef<Record<string, unknown>>({ options: [], ...open });
    const onOpen = vi.fn();
    mountView(() => picker({ ...props.value, 'onUpdate:open': onOpen }));
    const set = async (next: Record<string, unknown>): Promise<void> => {
      props.value = { ...props.value, ...next };
      await settle();
    };
    return { onOpen, set };
  };

  it.each([
    { name: 'a bound open', start: { open: false }, next: { open: true } },
    { name: 'a bound open from the start', start: { open: true }, next: {} },
    { name: 'a bound open and options without a time', start: { open: true, options: NO_TIME }, next: {} },
  ])('stays closed for $name, and opens with no report as soon as it has an option', async ({ start, next }) => {
    const user = userEvent.setup();
    const { onOpen, set } = mountEmpty(start);
    await set(next);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(root().getAttribute('data-state')).toBe('closed');
    await set({ options: AFTERNOON });
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('Afternoon');
    expect(onOpen).not.toHaveBeenCalled();
    trigger().focus();
    await user.keyboard('{Escape}');
    expect(onOpen.mock.calls).toEqual([[false]]);
  });

  it('stays closed when the bound open is false again before it has an option', async () => {
    const { onOpen, set } = mountEmpty({ open: true });
    await set({ open: false });
    await set({ options: AFTERNOON });
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('stays closed for defaultOpen with no report, until the user opens it', async () => {
    const user = userEvent.setup();
    const { onOpen, set } = mountEmpty({ defaultOpen: true });
    await set({});
    expect(root().getAttribute('data-state')).toBe('closed');
    await set({ options: AFTERNOON });
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    expect(onOpen.mock.calls).toEqual([[true]]);
  });

  const EMPTIED = [
    { how: 'an empty array', options: [] },
    { how: 'options without a time', options: NO_TIME },
  ];

  it.each(EMPTIED)('closes an open list for $how, and a bound open opens it again, with no report', async (row) => {
    const user = userEvent.setup();
    const { onOpen, set } = mountEmpty({ options: AFTERNOON, open: true });
    await settle();
    expect(list()).not.toBeNull();
    await set({ options: row.options });
    expect(list()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
    await set({ options: AFTERNOON });
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('Afternoon');
    expect(onOpen).not.toHaveBeenCalled();
    trigger().focus();
    await user.keyboard('{Escape}');
    expect(onOpen.mock.calls).toEqual([[false]]);
  });

  it.each(
    EMPTIED.flatMap((row) => [
      { ...row, name: 'a list the user opened', open: {} },
      { ...row, name: 'a defaultOpen list', open: { defaultOpen: true } },
    ]),
  )('closes $name for $how with no report, until the user opens it', async ({ options, open }) => {
    const user = userEvent.setup();
    const { onOpen, set } = mountEmpty({ options: AFTERNOON, ...open });
    await settle();
    if (list() === null) await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    onOpen.mockClear();
    await set({ options });
    expect(list()).toBeNull();
    await set({ options: AFTERNOON });
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    expect(onOpen.mock.calls).toEqual([[true]]);
  });

  it.each([
    { name: 'the trigger', focused: trigger },
    { name: 'a segment', focused: () => segment('hour') },
  ])('keeps the focus on $name and the visit when an open list loses its options', async ({ focused }) => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const { set } = mountEmpty({ options: AFTERNOON, open: true, onFocus, onBlur });
    await settle();
    focused().focus();
    await set({ options: [] });
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(focused());
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.click(document.body);
    await settle();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('leaves the focus where the user went when a bound open opens it again', async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const { onOpen, set } = mountEmpty({ options: AFTERNOON, open: true, onFocus });
    await settle();
    trigger().focus();
    await set({ options: [] });
    const next = document.body.appendChild(document.createElement('button'));
    onTestFinished(() => {
      next.remove();
    });
    await user.click(next);
    await settle();
    await set({ options: AFTERNOON });
    await settle();
    expect(list()).not.toBeNull();
    expect(document.activeElement).toBe(next);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('opens when the bound open goes to false and back to true after it has an option', async () => {
    const { onOpen, set } = mountEmpty({ open: true });
    await set({ options: AFTERNOON });
    await set({ open: false });
    await set({ open: true });
    expect(list()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('opens at the end of a lock when the bound open is true and it has an option by then', async () => {
    const { onOpen, set } = mountEmpty({ open: true });
    await set({ options: AFTERNOON, readonly: true });
    expect(list()).toBeNull();
    await set({ readonly: false });
    expect(list()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });
});

describe('TimePicker reports of the user', () => {
  it('reports a close that comes before the parent has rendered the opening', async () => {
    const open = shallowRef(false);
    const onOpen = vi.fn((next: boolean) => {
      open.value = next;
    });
    mountView(() => picker({ min: '09:00', max: '11:00', open: open.value, 'onUpdate:open': onOpen }));
    await settle();
    const press = (init: KeyboardEventInit): void => {
      segment('hour').dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true }));
    };
    press({ key: 'ArrowDown', altKey: true });
    press({ key: 'Escape' });
    await settle();
    expect(onOpen.mock.calls).toEqual([[true], [false]]);
    expect(list()).toBeNull();
  });
});
