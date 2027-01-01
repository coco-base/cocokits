// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { FormField } from '../../form-field';
import { mountView, pick, view } from '../../internal/tests/mount-helpers';
import { activeText, picker, root, segment, stubTopLayer, trigger } from './fixtures';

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
}

const READ_ONLY: readonly LockRow[] = [
  { name: 'read-only by itself', own: { readonly: true } },
  { name: 'read-only by its FormField', field: { readonly: true } },
];

const list = (): HTMLElement | null => screen.queryByRole('listbox');

/** Lets the observer of the fieldset and the renders after it run. */
const settle = async (): Promise<void> => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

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
    { how: 'an empty array', options: [] },
    { how: 'options without a time', options: NO_TIME },
  ])('closes for $how with one report, and the user opens it again with the selected option', async ({ options }) => {
    const user = userEvent.setup();
    const { onOpen, set } = mountEmpty({ options: AFTERNOON, open: true });
    await settle();
    expect(list()).not.toBeNull();
    await set({ options });
    expect(list()).toBeNull();
    expect(root().getAttribute('data-state')).toBe('closed');
    await set({ options: AFTERNOON });
    expect(list()).toBeNull();
    expect(onOpen.mock.calls).toEqual([[false]]);
    await user.click(trigger());
    await settle();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('Afternoon');
    expect(onOpen.mock.calls).toEqual([[false], [true]]);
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

  it('leaves the focus where the user went when the parent opens it again', async () => {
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
    await set({ options: AFTERNOON, open: false });
    await set({ open: true });
    expect(list()).not.toBeNull();
    expect(document.activeElement).toBe(next);
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls).toEqual([[false]]);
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
