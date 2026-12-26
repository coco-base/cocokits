// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { mountView, selectRoot, settle, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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

/** A Select in a FormField and a fieldset whose lock the test sets; `props` are read again on each render. */
function mountLocked(props: () => Record<string, unknown> = () => ({}), initial: LockRow | null = null) {
  const lock = shallowRef<LockRow | null>(initial);
  mountView(() =>
    h('fieldset', { disabled: lock.value?.fieldset ?? false }, [
      h(FormField, { ...lock.value?.field }, () => selectRoot({ ...lock.value?.own, ...props() })),
    ]),
  );
  return async (next: LockRow | null): Promise<void> => {
    lock.value = next;
    await nextTick();
    await settle();
  };
}

const openByUser = [
  {
    way: 'a press on the trigger',
    act: async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(trigger());
    },
  },
  {
    way: 'ArrowDown',
    act: async (user: ReturnType<typeof userEvent.setup>) => {
      trigger().focus();
      await user.keyboard('{ArrowDown}');
    },
  },
  {
    way: 'a typed character',
    act: async (user: ReturnType<typeof userEvent.setup>) => {
      trigger().focus();
      await user.keyboard('s');
    },
  },
];

describe.each(LOCKS)('Select after a close by a lock: $name', (lock) => {
  it('stays closed when the lock goes away, and emits nothing', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    onOpen.mockClear();
    await set(lock);
    expect(list()).toBeNull();
    await set(null);
    expect(list()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it.each(openByUser)('opens again on $way and emits true once', async ({ act }) => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ 'onUpdate:open': onOpen }));
    await user.click(trigger());
    await settle();
    await set(lock);
    await set(null);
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
    const set = mountLocked(() => ({ open: true, 'onUpdate:open': onOpen }));
    await settle();
    expect(list()).not.toBeNull();
    await set(lock);
    expect(list()).toBeNull();
    await set(null);
    expect(list()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  // Without a listener, a bound open of false is only the start value: the opening by the user is local state.
  it('stays closed with an open of false and no listener, until the parent sets it to true', async () => {
    const user = userEvent.setup();
    const open = ref(false);
    const set = mountLocked(() => ({ open: open.value }));
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    await set(lock);
    await set(null);
    expect(list()).toBeNull();
    open.value = true;
    await settle();
    expect(list()).not.toBeNull();
  });

  it('shows nothing for defaultOpen and emits nothing, also after the lock goes away', async () => {
    const onOpen = vi.fn();
    const set = mountLocked(() => ({ defaultOpen: true, 'onUpdate:open': onOpen }), lock);
    await settle();
    expect(list()).toBeNull();
    await set(null);
    expect(list()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });
});
