// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatePickerRoot, DateRangePickerRoot } from '../../date-picker';
import { must } from '../../date-picker/tests/fixtures';
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from '../../dialog';
import { stubOverlayBrowser } from '../../dialog/tests/fixtures';
import { MenuContent, MenuItem, MenuRoot, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger } from '../../menu';
import { PopoverClose, PopoverContent, PopoverRoot, PopoverTrigger } from '../../popover';

const EXIT = 80;
beforeEach(() => {
  stubOverlayBrowser();
  // Every overlay plays an exit animation, so it is still there with the focused element when the focus goes back.
  Element.prototype.getAnimations = function (this: Element) {
    if (this.getAttribute('data-state') !== 'closed') return [];
    const animation = {
      finished: new Promise((resolve) => setTimeout(resolve, EXIT)),
      animationName: 'exit',
      playState: 'running',
      effect: { getComputedTiming: () => ({ endTime: EXIT }) },
    };
    return [animation as unknown as Animation];
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  document.body.innerHTML = '';
});

type Root = Document | ShadowRoot;
const settle = (time = 60): Promise<void> => new Promise((resolve) => setTimeout(resolve, time));

function show(modes: readonly ShadowRootMode[], view: () => VNode | VNode[]): Root {
  let container = document.body.appendChild(document.createElement('div'));
  for (const mode of modes) container = container.attachShadow({ mode }).appendChild(document.createElement('div'));
  render({ render: view }, { container });
  return container.getRootNode() as Root;
}
const find = (root: Root, selector: string, text?: string): HTMLElement =>
  must(
    [...root.querySelectorAll<HTMLElement>(selector)].find(
      (element) => text === undefined || element.textContent === text,
    ),
  );
const key = async (root: Root, name: string): Promise<void> => {
  const init = { key: name, bubbles: true, composed: true, cancelable: true };
  must(root.activeElement).dispatchEvent(new KeyboardEvent('keydown', init));
  await settle(0);
};
const press = async (element: HTMLElement): Promise<void> => {
  element.focus();
  element.click();
  await settle();
};
const pressDay = (day: string) => (root: Root) => press(find(root, '.cck-calendar__cell-trigger', day));
const closeWith = (text: string) => (root: Root) => press(find(root, 'button', text));
const pressItem = (text: string) => (root: Root) => press(find(root, '[role=menuitem]', text));
const escape = (root: Root): Promise<void> => key(root, 'Escape');
const enter = (root: Root): Promise<void> => key(root, 'Enter');
const openSub = async (root: Root): Promise<void> => {
  find(root, '[role=menuitem]', 'Share').focus();
  await key(root, 'ArrowRight');
  await vi.waitFor(() => {
    expect(root.activeElement?.textContent.trim()).toBe('Email');
  });
};

const popover = (): VNode =>
  h(PopoverRoot, null, () => [
    h(PopoverTrigger, { 'data-t': '' }, () => 'Open'),
    h(PopoverContent, { 'aria-label': 'Share' }, () => h(PopoverClose, null, () => 'Done')),
  ]);
const dialog = (): VNode =>
  h(DialogRoot, null, () => [
    h(DialogTrigger, { 'data-t': '' }, () => 'Open'),
    h(DialogContent, { 'aria-label': 'Delete' }, () => h(DialogClose, null, () => 'Done')),
  ]);
const menu = (): VNode =>
  h(MenuRoot, null, () => [
    h(MenuTrigger, { 'data-t': '' }, () => 'Open'),
    h(MenuContent, null, () => [
      h(MenuItem, null, () => 'Edit'),
      h(MenuSub, null, () => [
        h(MenuSubTrigger, null, () => 'Share'),
        h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
      ]),
    ]),
  ]);
const picker = (): VNode => h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US' });
const range = (): VNode => h(DateRangePickerRoot, { 'aria-label': 'Trip', locale: 'en-US' });

const cases: [string, () => VNode, ((root: Root) => Promise<void>)[]][] = [
  ['Popover: Escape', popover, [escape]],
  ['Popover: Close', popover, [closeWith('Done')]],
  ['Dialog: Escape', dialog, [escape]],
  ['Dialog: Close', dialog, [closeWith('Done')]],
  ['Menu: Escape', menu, [escape]],
  ['Menu: an item', menu, [pressItem('Edit')]],
  ['Submenu: an item by mouse', menu, [openSub, pressItem('Email')]],
  ['Submenu: an item by Enter', menu, [openSub, enter]],
  ['Date picker: Escape', picker, [escape]],
  ['Date picker: a day', picker, [pressDay('10')]],
  ['Date range picker: Escape', range, [escape]],
  ['Date range picker: two days', range, [pressDay('10'), pressDay('12')]],
];
const PLACES: { modes: ShadowRootMode[] }[] = [
  { modes: [] },
  { modes: ['open'] },
  { modes: ['closed'] },
  { modes: ['open', 'closed'] },
  { modes: ['closed', 'open'] },
];

describe.each(PLACES)('the focus after a close, in $modes', ({ modes }) => {
  it.each(cases)('goes back to the trigger: %s', async (_name, view, steps) => {
    const root = show(modes, view);
    const trigger = find(root, '[data-t], [aria-label="Open calendar"]');
    await press(trigger);
    await vi.waitFor(() => {
      expect(root.activeElement).not.toBe(trigger);
    });
    for (const step of steps) await step(root);
    // A dialog gives the focus back after its exit, the others before it.
    await vi.waitFor(() => {
      expect(root.querySelector('[role=dialog], [role=menu], dialog')).toBeNull();
    });
    await settle();
    expect(root.activeElement).toBe(trigger);
  });

  it.each(['Escape', 'ArrowLeft'])('%s in a submenu goes back to its sub-trigger', async (name) => {
    const root = show(modes, menu);
    await press(find(root, '[data-t]'));
    await vi.waitFor(() => {
      expect(root.activeElement?.textContent.trim()).toBe('Edit');
    });
    await openSub(root);
    await key(root, name);
    await vi.waitFor(() => {
      expect(root.activeElement).toBe(find(root, '[role=menuitem]', 'Share'));
    });
  });

  it('goes back to the opener of a dialog without a trigger', async () => {
    const state = { open: false };
    let container = document.body.appendChild(document.createElement('div'));
    for (const mode of modes) container = container.attachShadow({ mode }).appendChild(document.createElement('div'));
    const view = {
      props: { open: Boolean },
      render: (props: { open: boolean }) => [
        h('button', 'Opener'),
        h(DialogRoot, { open: props.open }, () =>
          h(DialogContent, { 'aria-label': 'Delete' }, () => h('button', 'in')),
        ),
      ],
    };
    const page = render(view, { container, props: state });
    const root = container.getRootNode() as Root;
    const opener = find(root, 'button', 'Opener');
    opener.focus();
    await page.rerender({ open: true });
    await settle();
    expect(root.activeElement?.textContent).toBe('in');
    await page.rerender({ open: false });
    await vi.waitFor(() => {
      expect(root.activeElement).toBe(opener);
    });
  });
});

describe.each(PLACES.slice(0, 3))('one Tab out of an overlay, in $modes', ({ modes }) => {
  it.each([
    ['Popover', 'end', 'after'],
    ['Popover', 'start', 'Open'],
    ['Menu', 'end', 'after'],
    ['Menu', 'start', 'Open'],
  ])('%s asks to close once over the %s guard', async (name, side, to) => {
    const asked = vi.fn();
    let refuse = true;
    const outside = vi.fn((event: Event) => {
      if (refuse) event.preventDefault();
    });
    const props = { open: true, 'onUpdate:open': asked };
    const root = show(modes, () => [
      name === 'Menu'
        ? h(MenuRoot, props, () => [
            h(MenuTrigger, null, () => 'Open'),
            h(MenuContent, { onFocusOutside: outside }, () => h(MenuItem, null, () => 'Edit')),
          ])
        : h(PopoverRoot, props, () => [
            h(PopoverTrigger, null, () => 'Open'),
            h(PopoverContent, { 'aria-label': 'Share', onFocusOutside: outside }, () => h('button', 'in')),
          ]),
      h('button', 'after'),
      h('button', 'next'),
    ]);
    await vi.waitFor(() => {
      expect(root.activeElement?.textContent.trim()).toBe(name === 'Menu' ? 'Edit' : 'in');
    });
    const content = find(root, '[role=dialog], [role=menu]');
    const guard = side === 'end' ? content.nextElementSibling : content.previousElementSibling;
    (guard as HTMLElement).focus();
    expect(root.activeElement?.textContent).toBe(to);
    await settle();
    expect([asked.mock.calls.length, outside.mock.calls.length]).toEqual([0, 1]);
    // The listener kept the overlay open, so the next move of the focus asks again, and closes it now.
    refuse = false;
    find(root, 'button', 'next').focus();
    await settle();
    expect([asked.mock.calls.length, outside.mock.calls.length]).toEqual([1, 2]);
  });
});
