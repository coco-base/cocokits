// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { blurOnRemove } from '../../internal/tests/lose-focus';
import { SelectFooter, SelectHeader, SelectSearch } from '../index';
import { gone, item, mountView, selectRoot, settle, stubOverlayBrowser } from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const trigger = (): HTMLElement => screen.getByRole('combobox', { name: 'Dish' });
const search = (): HTMLElement => screen.getByRole('combobox', { name: 'Search' });
const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
const field = (): Element | null => document.querySelector('.cck-form-field');
const isMarked = (): boolean => field()?.hasAttribute('data-focused') === true;
const isTouched = (): boolean => field()?.hasAttribute('data-touched') === true;

const items = (filter: boolean) => () => [
  h(SelectHeader, null, () => (filter ? h(SelectSearch) : [])),
  item('Pizza'),
  item('Pasta'),
  h(SelectFooter, null, () => h('button', { type: 'button' }, 'Add')),
];

/** Mounts a Select with a search in a field. A press opens the list, or its owner with `owned`. */
async function setup({ refuse = false, owned = false, ...root }: Record<string, unknown> = {}) {
  const user = userEvent.setup();
  const log: string[] = [];
  const props = shallowRef(owned ? { open: false } : root);
  const onPointerDownOutside = (event: Event): void => {
    if (refuse) event.preventDefault();
  };
  mountView(() => [
    h(FormField, null, () =>
      selectRoot(
        {
          filter: true,
          onBlur: () => log.push('blur'),
          'onUpdate:modelValue': (value: unknown) => log.push(`value ${String(value)}`),
          ...props.value,
        },
        { items: items(root.filter !== false), content: { onPointerDownOutside } },
      ),
    ),
    h('button', { type: 'button' }, 'Outside'),
  ]);
  if (owned) props.value = { open: true };
  else await user.click(trigger());
  await settle();
  expect(document.activeElement).toBe(root.filter === false ? trigger() : search());
  // The trigger and the list are one place for the focus.
  expect(isMarked()).toBe(true);
  expect(isTouched()).toBe(false);
  expect(log).toEqual([]);
  return { user, log, props };
}

/** Presses with a finger. The browser moves the focus after the finger went up and before the `click`. */
async function tap(element: HTMLElement): Promise<void> {
  await fireEvent.pointerDown(element, { pointerType: 'touch' });
  await fireEvent.pointerUp(element, { pointerType: 'touch' });
  element.focus();
  element.click();
}

describe('Select with a search, one place for the focus', () => {
  it('chooses the highlighted option and is left once by a press outside', async () => {
    const { user, log } = await setup();
    await user.click(outside());
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'blur']);
    expect(document.activeElement).toBe(outside());
    expect(isMarked()).toBe(false);
    expect(isTouched()).toBe(true);
  });

  it.each([
    ['a press outside', () => fireEvent.pointerDown(outside(), { pointerType: 'mouse' })],
    ['Tab', () => fireEvent.keyDown(search(), { key: 'Tab' })],
    ['Shift+Tab', () => fireEvent.keyDown(search(), { key: 'Tab', shiftKey: true })],
  ])('moves the focus to the trigger at once on %s, so the browser goes on from there', async (_name, act) => {
    const { log } = await setup();
    const done = act();
    expect(document.activeElement).toBe(trigger());
    await done;
    await settle();
    expect(log).toEqual(['value Pizza']);
    expect(isMarked()).toBe(true);
    outside().focus();
    await settle();
    expect(log).toEqual(['value Pizza', 'blur']);
  });

  it('leaves a Tab that the search does not handle alone', async () => {
    const { log } = await setup();
    await fireEvent.keyDown(search(), { key: 'Tab', ctrlKey: true });
    expect(document.activeElement).toBe(search());
    expect(log).toEqual([]);
  });

  it('closes a multiple Select without a change on a press outside', async () => {
    const { user, log } = await setup({ multiple: true });
    await user.click(outside());
    await gone();
    await settle();
    expect(log).toEqual(['blur']);
  });

  it('keeps the focus in the search and reports nothing when a tap outside is refused', async () => {
    const { log } = await setup({ refuse: true });
    await tap(outside());
    await settle();
    expect(document.activeElement).toBe(search());
    expect(log).toEqual([]);
    expect(isMarked()).toBe(true);
    expect(isTouched()).toBe(false);
  });

  it.each(
    [true, false].flatMap((filter) =>
      ['{Enter}', '{Tab}', 'option', 'press', 'focus'].map((way) => [filter, way] as const),
    ),
  )('filter %s: tells the value first and then the close, by %s', async (filter, way) => {
    const log: string[] = [];
    const { user } = await setup({
      filter,
      'onUpdate:modelValue': (value: unknown) => log.push(`value ${String(value)}`),
      'onUpdate:open': (open: boolean) => log.push(`open ${String(open)}`),
    });
    log.length = 0;
    if (way === 'option') await user.click(screen.getByRole('option', { name: 'Pizza' }));
    else if (way === 'press') await user.click(outside());
    else if (way === 'focus') outside().focus();
    else await user.keyboard(way);
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'open false']);
  });

  it('is left once by a tap outside', async () => {
    const { log } = await setup();
    await tap(outside());
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'blur']);
    expect(document.activeElement).toBe(outside());
  });

  it('chooses the highlighted option when code moves the focus out of the search', async () => {
    const { log } = await setup();
    outside().focus();
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'blur']);
    expect(document.activeElement).toBe(outside());
  });

  it('stays open when the focus moves from the search to the footer', async () => {
    const { log } = await setup();
    screen.getByRole('button', { name: 'Add' }).focus();
    await settle();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(log).toEqual([]);
    expect(isMarked()).toBe(true);
  });

  it('keeps the focus in the search while the trigger is pressed, and the click closes the list', async () => {
    const { log } = await setup();
    // Without the default action WebKit does not take the focus off the search.
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    trigger().dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    trigger().click();
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual([]);
  });

  it('gives the focus to a pressed button of the footer, and keeps it on a press beside one', async () => {
    const { log } = await setup();
    const add = screen.getByRole('button', { name: 'Add' });
    const press = (element: Element | null): boolean =>
      element?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })) === false;
    expect(press(add.parentElement)).toBe(true);
    expect(document.activeElement).toBe(search());
    expect(press(add)).toBe(true);
    expect(document.activeElement).toBe(add);
    await settle();
    expect(log).toEqual([]);
  });

  it('is not left when the window goes to the background', async () => {
    const { log } = await setup();
    await fireEvent.focusOut(search(), { relatedTarget: null });
    await settle();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(log).toEqual([]);
    expect(isMarked()).toBe(true);
  });

  it.each([
    ['{Escape}', []],
    ['{Enter}', ['value Pizza']],
  ])('is not left when %s closes the list and the browser reports the removed search', async (key, reports) => {
    const { user, log } = await setup();
    blurOnRemove();
    await user.keyboard(key);
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual(reports);
    expect(isMarked()).toBe(true);
    expect(isTouched()).toBe(false);
  });

  it('gives the focus to the trigger and is not left when the owner closes the list', async () => {
    const { log, props } = await setup({ owned: true });
    blurOnRemove();
    props.value = { open: false };
    await nextTick();
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual([]);
    expect(isMarked()).toBe(true);
    expect(isTouched()).toBe(false);
  });

  it('keeps the focus in the search on a press beside it in the header', async () => {
    await setup();
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    search().parentElement?.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(search());
  });
});

describe.each([true, false])('Select (filter %s), a handler of the app that moves the focus', (filter) => {
  const moveOut = (): void => {
    outside().focus();
  };

  it.each([
    ['a choice, from the value', '{ArrowDown}{Enter}', 'value', ['value Pasta', 'open false']],
    ['a choice, from the close', '{ArrowDown}{Enter}', 'open', ['value Pasta', 'open false']],
    ['Escape', '{ArrowDown}{Escape}', 'open', ['open false']],
  ])('reports %s once and leaves the focus there', async (_name, keys, from, reports) => {
    const user = userEvent.setup();
    const log: string[] = [];
    mountView(() => [
      h(FormField, null, () =>
        selectRoot(
          {
            filter,
            onBlur: () => log.push('blur'),
            'onUpdate:modelValue': (value: unknown) => {
              log.push(`value ${String(value)}`);
              if (from === 'value') moveOut();
            },
            'onUpdate:open': (isOpen: boolean) => {
              if (isOpen) return;
              log.push('open false');
              if (from === 'open') moveOut();
            },
          },
          { items: items(filter) },
        ),
      ),
      h('button', { type: 'button' }, 'Outside'),
    ]);
    await user.click(trigger());
    await settle();
    await user.keyboard(keys);
    await gone();
    await settle();
    expect(log.filter((line) => line !== 'blur')).toEqual(reports);
    expect(log.filter((line) => line === 'blur')).toHaveLength(1);
    expect(document.activeElement).toBe(outside());
    expect(isMarked()).toBe(false);
  });

  it('reports a choice once to an owner that binds the value and the open state', async () => {
    const log: string[] = [];
    const bound = shallowRef<{ modelValue: unknown; open: boolean }>({ modelValue: null, open: true });
    mountView(() => [
      selectRoot(
        {
          filter,
          ...bound.value,
          'onUpdate:modelValue': (modelValue: unknown) => {
            log.push(`value ${String(modelValue)}`);
            bound.value = { ...bound.value, modelValue };
            moveOut();
          },
          'onUpdate:open': (open: boolean) => {
            log.push(`open ${String(open)}`);
            bound.value = { ...bound.value, open };
          },
        },
        { items: items(filter) },
      ),
      h('button', { type: 'button' }, 'Outside'),
    ]);
    await settle();
    (filter ? search() : trigger()).focus();
    // A tap moves no highlight: it is still on the first option.
    await fireEvent.click(screen.getByRole('option', { name: 'Pasta' }));
    await gone();
    expect(log).toEqual(['value Pasta', 'open false']);
  });
});
