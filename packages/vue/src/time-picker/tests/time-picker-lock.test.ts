// @vitest-environment jsdom
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { mountView } from '../../internal/tests/mount-helpers';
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

const LOCKS: readonly LockRow[] = [
  { name: 'read-only by itself', own: { readonly: true } },
  { name: 'disabled by itself', own: { disabled: true } },
  { name: 'read-only by its FormField', field: { readonly: true } },
  { name: 'disabled by its FormField', field: { disabled: true } },
  { name: 'disabled by its fieldset', fieldset: true },
];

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
  it('reports the close once, stays closed when the lock goes away, and reports nothing more', async () => {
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
    expect(onOpen.mock.calls).toEqual([[false]]);
    await set(null);
    expect(list()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onOpen.mock.calls).toEqual([[false]]);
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

  it('opens again for a bound open that still says true, with no emit but the close', async () => {
    const onOpen = vi.fn();
    // The parent ignores the reported close, so its `open` stays true.
    const set = mountLocked(() => ({ open: true, 'onUpdate:open': onOpen }));
    await settle();
    expect(list()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    await set(lock);
    expect(list()).toBeNull();
    expect(onOpen.mock.calls).toEqual([[false]]);
    await set(null);
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:00 AM');
    expect(onOpen.mock.calls).toEqual([[false]]);
  });

  it('stays closed with v-model:open, whose parent took the close over, until the user opens it', async () => {
    const user = userEvent.setup();
    const open = shallowRef(true);
    const onOpen = vi.fn((next: boolean) => {
      open.value = next;
    });
    const set = mountLocked(() => ({ open: open.value, 'onUpdate:open': onOpen }));
    await settle();
    expect(list()).not.toBeNull();
    await set(lock);
    expect(open.value).toBe(false);
    await set(null);
    expect(list()).toBeNull();
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    expect(onOpen.mock.calls).toEqual([[false], [true]]);
  });

  it('reports one close for a defaultOpen that starts locked, and stays closed after the lock', async () => {
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ defaultOpen: true, 'onUpdate:open': onOpen }), lock);
    await settle();
    expect(list()).toBeNull();
    expect(onOpen.mock.calls).toEqual([[false]]);
    await set(null);
    expect(list()).toBeNull();
    expect(onOpen.mock.calls).toEqual([[false]]);
  });
});
