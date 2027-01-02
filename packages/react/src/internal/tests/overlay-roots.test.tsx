// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { Dialog } from '../../dialog';
import { cssAnimation, stubTopLayer } from '../../dialog/tests/fixtures';
import { Menu } from '../../menu';
import { Popover } from '../../popover';
import { must } from './choice-fixtures';

const EXIT = 80;
beforeEach(() => {
  stubTopLayer();
  // Every overlay plays an exit animation, so it is still there with the focused element when the focus goes back.
  Element.prototype.getAnimations = function (this: Element) {
    return this.getAttribute('data-state') === 'closed'
      ? [cssAnimation(new Promise((resolve) => setTimeout(resolve, EXIT)))]
      : [];
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  document.body.innerHTML = '';
});

type Root = Document | ShadowRoot;
const settle = (time = 60): Promise<void> =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, time));
  });

function show(modes: readonly ShadowRootMode[], view: ReactElement): Root {
  let container = document.body.appendChild(document.createElement('div'));
  for (const mode of modes) container = container.attachShadow({ mode }).appendChild(document.createElement('div'));
  render(view, { container });
  return container.getRootNode() as Root;
}
const find = (root: Root, selector: string, text?: string): HTMLElement =>
  must(
    [...root.querySelectorAll<HTMLElement>(selector)].find(
      (element) => text === undefined || element.textContent === text,
    ),
  );
const key = (root: Root, name: string): void => {
  fireEvent.keyDown(must(root.activeElement), { key: name });
};
const press = async (element: HTMLElement): Promise<void> => {
  element.focus();
  fireEvent.click(element);
  await settle();
};
const pressDay = (day: string) => (root: Root) => press(find(root, '.cck-calendar__cell-trigger', day));
const closeWith = (text: string) => (root: Root) => press(find(root, 'button', text));
const pressItem = (text: string) => (root: Root) => press(find(root, '[role=menuitem]', text));
const escape = (root: Root): void => {
  key(root, 'Escape');
};
const openSub = async (root: Root): Promise<void> => {
  find(root, '[role=menuitem]', 'Share').focus();
  key(root, 'ArrowRight');
  await waitFor(() => {
    expect(root.activeElement?.textContent.trim()).toBe('Email');
  });
};

const popover = (
  <Popover.Root>
    <Popover.Trigger data-t="">Open</Popover.Trigger>
    <Popover.Content aria-label="Share">
      <Popover.Close>Done</Popover.Close>
    </Popover.Content>
  </Popover.Root>
);
const dialog = (
  <Dialog.Root>
    <Dialog.Trigger data-t="">Open</Dialog.Trigger>
    <Dialog.Content aria-label="Delete">
      <Dialog.Close>Done</Dialog.Close>
    </Dialog.Content>
  </Dialog.Root>
);
const menu = (
  <Menu.Root>
    <Menu.Trigger data-t="">Open</Menu.Trigger>
    <Menu.Content>
      <Menu.Item>Edit</Menu.Item>
      <Menu.Sub>
        <Menu.SubTrigger>Share</Menu.SubTrigger>
        <Menu.SubContent>
          <Menu.Item>Email</Menu.Item>
        </Menu.SubContent>
      </Menu.Sub>
    </Menu.Content>
  </Menu.Root>
);
const picker = <DatePicker.Root aria-label="Visit" locale="en-US" />;
const range = <DateRangePicker.Root aria-label="Trip" locale="en-US" />;

type Close = (root: Root) => void | Promise<void>;
const cases: [string, ReactElement, Close[]][] = [
  ['Popover: Escape', popover, [escape]],
  ['Popover: Close', popover, [closeWith('Done')]],
  ['Dialog: Escape', dialog, [escape]],
  ['Dialog: Close', dialog, [closeWith('Done')]],
  ['Menu: Escape', menu, [escape]],
  ['Menu: an item', menu, [pressItem('Edit')]],
  ['Submenu: an item by mouse', menu, [openSub, pressItem('Email')]],
  [
    'Submenu: an item by Enter',
    menu,
    [
      openSub,
      (root) => {
        key(root, 'Enter');
      },
    ],
  ],
  ['Date picker: Escape', picker, [escape]],
  ['Date picker: a day', picker, [pressDay('10')]],
  ['Date range picker: Escape', range, [escape]],
  ['Date range picker: two days', range, [pressDay('10'), pressDay('12')]],
];

describe.each([[], ['open'], ['closed'], ['open', 'closed'], ['closed', 'open']].map((modes) => ({ modes })))(
  'the focus after a close, in $modes',
  ({ modes }) => {
    it.each(cases)('goes back to the trigger: %s', async (_name, view, steps) => {
      const root = show(modes as ShadowRootMode[], view);
      const trigger = find(root, '[data-t], [aria-label="Open calendar"]');
      await press(trigger);
      await waitFor(() => {
        expect(root.activeElement).not.toBe(trigger);
      });
      for (const step of steps) await step(root);
      // A dialog gives the focus back after its exit, the others before it.
      await waitFor(() => {
        expect(root.querySelector('[role=dialog], [role=menu], dialog')).toBeNull();
      });
      await settle();
      expect(root.activeElement).toBe(trigger);
    });

    it.each(['Escape', 'ArrowLeft'])('%s in a submenu goes back to its sub-trigger', async (name) => {
      const root = show(modes as ShadowRootMode[], menu);
      await press(find(root, '[data-t]'));
      await waitFor(() => {
        expect(root.activeElement?.textContent.trim()).toBe('Edit');
      });
      await openSub(root);
      key(root, name);
      await vi.waitFor(() => {
        expect(root.activeElement).toBe(find(root, '[role=menuitem]', 'Share'));
      });
    });
  },
);

describe.each([[], ['closed']].map((modes) => ({ modes })))('one Tab out of an overlay, in $modes', ({ modes }) => {
  it.each([
    ['Popover', 'end', 'after'],
    ['Popover', 'start', 'Open'],
    ['Menu', 'end', 'after'],
    ['Menu', 'start', 'Open'],
  ])('%s asks to close once over the %s guard', async (name, side, to) => {
    // The overlay stays open, so the next move of the focus asks again.
    const asked = vi.fn((_open: boolean, details: { cancel: () => void }) => {
      details.cancel();
    });
    const outside = vi.fn();
    const root = show(
      modes as ShadowRootMode[],
      <>
        {name === 'Menu' ? (
          <Menu.Root open onOpenChange={asked}>
            <Menu.Trigger>Open</Menu.Trigger>
            <Menu.Content onFocusOutside={outside}>
              <Menu.Item>Edit</Menu.Item>
            </Menu.Content>
          </Menu.Root>
        ) : (
          <Popover.Root open onOpenChange={asked}>
            <Popover.Trigger>Open</Popover.Trigger>
            <Popover.Content aria-label="Share" onFocusOutside={outside}>
              <button>in</button>
            </Popover.Content>
          </Popover.Root>
        )}
        <button>after</button>
        <button>next</button>
      </>,
    );
    await waitFor(() => {
      expect(root.activeElement?.textContent.trim()).toBe(name === 'Menu' ? 'Edit' : 'in');
    });
    const content = find(root, '[role=dialog], [role=menu]');
    const guard = side === 'end' ? content.nextElementSibling : content.previousElementSibling;
    act(() => {
      (guard as HTMLElement).focus();
    });
    expect(root.activeElement?.textContent).toBe(to);
    await settle();
    expect([asked.mock.calls.length, outside.mock.calls.length]).toEqual([1, 1]);
    act(() => {
      find(root, 'button', 'next').focus();
    });
    await settle();
    expect([asked.mock.calls.length, outside.mock.calls.length]).toEqual([2, 2]);
  });
});
