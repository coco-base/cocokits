// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Select } from '../index';
import type { SelectOpenChangeDetails, SelectRootProps } from '../select.types';
import { gone, must, nextTask, Opt, reasonsOf, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const trigger = (): HTMLElement => screen.getByRole('combobox', { name: 'Dish' });
const search = (): HTMLElement => screen.getByRole('combobox', { name: 'Search' });
const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
const field = (): HTMLElement => must(document.querySelector<HTMLElement>('#field'));
const isMarked = (): boolean => field().hasAttribute('data-focused');
const isTouched = (): boolean => field().hasAttribute('data-touched');

function Page({
  refuse = false,
  ...root
}: SelectRootProps<string, boolean> & { readonly refuse?: boolean }): ReactElement {
  return (
    <StrictMode>
      <FormField id="field">
        <Select.Root filter {...root}>
          <Select.Trigger aria-label="Dish">
            <Select.Value placeholder="Choose a dish" />
          </Select.Trigger>
          <Select.Content
            onPointerDownOutside={(event) => {
              if (refuse) event.preventDefault();
            }}
          >
            <Select.Header>{root.filter !== false && <Select.Search />}</Select.Header>
            <Opt value="Pizza">Pizza</Opt>
            <Opt value="Pasta">Pasta</Opt>
            <Select.Footer>
              <button type="button">Add</button>
              {createPortal(<button type="button">New dish</button>, document.body)}
            </Select.Footer>
          </Select.Content>
        </Select.Root>
      </FormField>
      <button type="button">Outside</button>
    </StrictMode>
  );
}

const settle = (): Promise<void> => act(nextTask);

/** Renders the page and opens the list by a press, unless its owner opened it. */
async function setup(props: Parameters<typeof Page>[0] = {}) {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const { rerender } = render(<Page onValueChange={onValueChange} {...props} />);
  if (props.open !== true) await user.click(trigger());
  expect(document.activeElement).toBe(props.filter === false ? trigger() : search());
  expect(isMarked()).toBe(true);
  expect(isTouched()).toBe(false);
  // Every end of the visit that the field shows.
  let leaves = 0;
  const observer = new MutationObserver(() => {
    if (!isMarked()) leaves += 1;
  });
  observer.observe(field(), { attributes: true, attributeFilter: ['data-focused'] });
  return { user, rerender, onValueChange, leaves: () => leaves };
}

/** Presses with a finger. The browser moves the focus after the finger went up and before the `click`. */
function tap(element: HTMLElement): void {
  fireEvent.pointerDown(element, { pointerType: 'touch' });
  fireEvent.pointerUp(element, { pointerType: 'touch' });
  act(() => {
    element.focus();
  });
  act(() => {
    element.click();
  });
}

describe('Select with a search, one place for the focus', () => {
  it('chooses the highlighted option and is left once by a press outside', async () => {
    const { user, onValueChange, leaves } = await setup();
    await user.click(outside());
    await gone();
    await settle();
    expect(reasonsOf(onValueChange)).toEqual([['Pizza', 'user']]);
    expect(leaves()).toBe(1);
    expect(isTouched()).toBe(true);
    expect(document.activeElement).toBe(outside());
  });

  it.each([
    ['a press outside', () => fireEvent.pointerDown(outside(), { pointerType: 'mouse' })],
    ['Tab', () => fireEvent.keyDown(search(), { key: 'Tab' })],
    ['Shift+Tab', () => fireEvent.keyDown(search(), { key: 'Tab', shiftKey: true })],
  ])('moves the focus to the trigger at once on %s, so the browser goes on from there', async (_name, press) => {
    const { onValueChange, leaves } = await setup();
    press();
    expect(document.activeElement).toBe(trigger());
    expect(reasonsOf(onValueChange)).toEqual([['Pizza', 'user']]);
    await settle();
    expect(leaves()).toBe(0);
    expect(isTouched()).toBe(false);
    act(() => {
      outside().focus();
    });
    await settle();
    expect(leaves()).toBe(1);
    expect(isTouched()).toBe(true);
  });

  it('closes a multiple Select without a change on a press outside', async () => {
    const { user, onValueChange, leaves } = await setup({ multiple: true });
    await user.click(outside());
    await gone();
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(leaves()).toBe(1);
  });

  it('keeps the focus in the search and reports nothing when a tap outside is refused', async () => {
    const { onValueChange, leaves } = await setup({ refuse: true });
    tap(outside());
    await settle();
    expect(document.activeElement).toBe(search());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(leaves()).toBe(0);
    expect(isTouched()).toBe(false);
  });

  it.each(
    [true, false].flatMap((filter) =>
      ['{Enter}', '{Tab}', 'option', 'press', 'focus'].map((way) => [filter, way] as const),
    ),
  )('filter %s: tells the value first and then the close, by %s', async (filter, way) => {
    const log: string[] = [];
    const { user } = await setup({
      onValueChange: (value) => log.push(`value ${String(value)}`),
      onOpenChange: (open) => log.push(`open ${String(open)}`),
      filter,
    });
    log.length = 0;
    if (way === 'option') await user.click(screen.getByRole('option', { name: 'Pizza' }));
    else if (way === 'press') await user.click(outside());
    else if (way === 'focus')
      act(() => {
        outside().focus();
      });
    else await user.keyboard(way);
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'open false']);
  });

  it('tells the value once when Tab moves the focus on before the close is rendered', async () => {
    const { onValueChange } = await setup({ filter: false, value: null });
    act(() => {
      trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
      outside().focus();
    });
    await gone();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('is left once by a tap outside', async () => {
    const { onValueChange, leaves } = await setup();
    tap(outside());
    await gone();
    await settle();
    expect(reasonsOf(onValueChange)).toEqual([['Pizza', 'user']]);
    expect(leaves()).toBe(1);
    expect(isTouched()).toBe(true);
    expect(document.activeElement).toBe(outside());
  });

  it('chooses the highlighted option when code moves the focus out of the search', async () => {
    const { onValueChange, leaves } = await setup();
    act(() => {
      outside().focus();
    });
    await gone();
    await settle();
    expect(reasonsOf(onValueChange)).toEqual([['Pizza', 'user']]);
    expect(leaves()).toBe(1);
    expect(document.activeElement).toBe(outside());
  });

  it('stays open when the focus moves to the footer, and is left once from there', async () => {
    const { user, onValueChange, leaves } = await setup();
    act(() => {
      screen.getByRole('button', { name: 'Add' }).focus();
    });
    await settle();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(leaves()).toBe(0);
    await user.click(outside());
    await gone();
    await settle();
    expect(leaves()).toBe(1);
  });

  it('keeps the focus in the search while the trigger is pressed, and the click closes the list', async () => {
    const { onValueChange, leaves } = await setup();
    // Without the default action WebKit does not take the focus off the search.
    expect(fireEvent.mouseDown(trigger())).toBe(false);
    fireEvent.click(trigger());
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(leaves()).toBe(0);
  });

  it('gives the focus to a pressed button of the footer, and keeps it on a press beside one', async () => {
    const { leaves } = await setup();
    const add = screen.getByRole('button', { name: 'Add' });
    expect(fireEvent.mouseDown(must(add.parentElement))).toBe(false);
    expect(document.activeElement).toBe(search());
    expect(fireEvent.mouseDown(add)).toBe(false);
    expect(document.activeElement).toBe(add);
    await settle();
    expect(leaves()).toBe(0);
  });

  it('is not left when the window goes to the background', async () => {
    const { leaves } = await setup();
    fireEvent.focusOut(search(), { relatedTarget: null });
    await settle();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(leaves()).toBe(0);
    expect(isTouched()).toBe(false);
  });

  it.each(['{Escape}', '{Enter}'])('is not left when %s closes the list', async (key) => {
    const { user, leaves } = await setup();
    await user.keyboard(key);
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(leaves()).toBe(0);
    expect(isTouched()).toBe(false);
  });

  it('gives the focus to the trigger and is not left when the owner closes the list', async () => {
    const { rerender, leaves, onValueChange } = await setup({ open: true });
    rerender(<Page open={false} onValueChange={onValueChange} />);
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(leaves()).toBe(0);
    expect(isTouched()).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the visit when the owner opens the list again during its exit animation', async () => {
    const { rerender } = await setup({ open: true });
    const exit = {
      finished: new Promise(() => undefined),
      animationName: 'exit',
      playState: 'running',
      effect: { getComputedTiming: () => ({ endTime: 300 }) },
    } as unknown as Animation;
    must(search().closest<HTMLElement>('.cck-select__content')).getAnimations = () => [exit];
    const input = search();
    rerender(<Page open={false} />);
    await settle();
    expect(input.isConnected).toBe(true);
    expect(document.activeElement).toBe(trigger());
    expect(isMarked()).toBe(true);
    rerender(<Page open />);
    await settle();
    expect(document.activeElement).toBe(search());
    expect(isMarked()).toBe(true);
  });

  it('is left when the focus goes from the footer to an overlay that the footer opened', async () => {
    const { onValueChange } = await setup();
    act(() => {
      screen.getByRole('button', { name: 'Add' }).focus();
    });
    act(() => {
      screen.getByRole('button', { name: 'New dish' }).focus();
    });
    await settle();
    expect(isMarked()).toBe(false);
    expect(isTouched()).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe.each([true, false])('Select (filter %s), a handler of the app that moves the focus', (filter) => {
  const open = async (props: SelectRootProps<string, boolean>) => {
    const user = userEvent.setup();
    render(<Page {...props} filter={filter} />);
    await user.click(trigger());
    await settle();
    return user;
  };
  const moveOut = (): void => {
    outside().focus();
  };

  it.each([
    ['a choice', '{ArrowDown}{Enter}', [['Pasta', 'user']], 'select'],
    ['Escape', '{ArrowDown}{Escape}', [], 'escape'],
  ])('reports %s once from onOpenChange and leaves the focus there', async (_name, keys, values, reason) => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn((isOpen: boolean) => {
      if (!isOpen) moveOut();
    });
    const user = await open({ onValueChange, onOpenChange });
    onOpenChange.mockClear();
    await user.keyboard(keys);
    await gone();
    await settle();
    expect(reasonsOf(onValueChange)).toEqual(values);
    expect(reasonsOf(onOpenChange)).toEqual([[false, reason]]);
    expect(document.activeElement).toBe(outside());
    expect(isMarked()).toBe(false);
    expect(isTouched()).toBe(true);
  });

  it('reports a choice once from onValueChange and leaves the focus there', async () => {
    const onValueChange = vi.fn(moveOut);
    const onOpenChange = vi.fn();
    const user = await open({ onValueChange, onOpenChange });
    onOpenChange.mockClear();
    await user.click(screen.getByRole('option', { name: 'Pasta' }));
    await gone();
    await settle();
    expect(reasonsOf(onValueChange)).toEqual([['Pasta', 'user']]);
    expect(reasonsOf(onOpenChange)).toEqual([[false, 'select']]);
    expect(document.activeElement).toBe(outside());
  });

  it('closes the list when the handler refuses the choice and moves the focus out', async () => {
    const onOpenChange = vi.fn();
    const user = await open({
      value: null,
      onValueChange: (_value, details) => {
        details.cancel();
        moveOut();
      },
      onOpenChange,
    });
    onOpenChange.mockClear();
    await user.click(screen.getByRole('option', { name: 'Pasta' }));
    await gone();
    await settle();
    expect(reasonsOf(onOpenChange)).toEqual([[false, 'blur']]);
    expect(document.activeElement).toBe(outside());
  });

  it.each([undefined, null])('keeps the chosen value when the close is refused (value %s)', async (value) => {
    const onValueChange = vi.fn(moveOut);
    const onOpenChange = vi.fn((_isOpen: boolean, details: SelectOpenChangeDetails) => {
      if (details.reason === 'select') details.cancel();
    });
    await open({ value, onValueChange, onOpenChange });
    onOpenChange.mockClear();
    // A tap moves no highlight: it is still on the first option.
    fireEvent.click(screen.getByRole('option', { name: 'Pasta' }));
    await gone();
    expect(reasonsOf(onValueChange)).toEqual([['Pasta', 'user']]);
    expect(reasonsOf(onOpenChange)).toEqual([
      [false, 'select'],
      [false, 'blur'],
    ]);
  });

  it('tells a refused choice once', async () => {
    const onValueChange = vi.fn((_value: unknown, details: { cancel: () => void }) => {
      details.cancel();
      moveOut();
    });
    await open({ onValueChange });
    fireEvent.click(screen.getByRole('option', { name: 'Pasta' }));
    await gone();
    expect(reasonsOf(onValueChange)).toEqual([['Pasta', 'user']]);
  });

  it('closes a multiple Select whose handler moves the focus out', async () => {
    const onValueChange = vi.fn(moveOut);
    const user = await open({ multiple: true, onValueChange });
    await user.click(screen.getByRole('option', { name: 'Pasta' }));
    await gone();
    await settle();
    expect(reasonsOf(onValueChange)).toEqual([[['Pasta'], 'user']]);
    expect(document.activeElement).toBe(outside());
  });
});
