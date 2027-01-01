import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports } from '../date-picker';
import { CckDialogImports } from '../dialog';
import { stubOverlayApis } from '../dialog/tests/overlay-stubs';
import { CckMenuImports } from '../menu';
import { CckPopoverImports } from '../popover';

const EXIT = 80;
beforeEach(() => {
  stubOverlayApis();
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
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  document.querySelectorAll('[data-place]').forEach((element) => {
    element.remove();
  });
});

type Root = Document | ShadowRoot;
const settle = (time = 60): Promise<void> => new Promise((resolve) => setTimeout(resolve, time));

const imports = [...CckPopoverImports, ...CckDialogImports, ...CckMenuImports, ...CckDatePickerImports];

/** Renders the template and moves the app into roots in each other. */
async function show(modes: readonly ShadowRootMode[], template: string, properties = {}): Promise<Root> {
  const { fixture } = await render(template, { imports, componentProperties: properties });
  let container = document.body.appendChild(document.createElement('div'));
  container.dataset.place = '';
  for (const mode of modes) container = container.attachShadow({ mode }).appendChild(document.createElement('div'));
  container.append(fixture.nativeElement as HTMLElement);
  return container.getRootNode() as Root;
}
const find = (root: Root, selector: string, text?: string): HTMLElement => {
  const found = [...root.querySelectorAll<HTMLElement>(selector)].find(
    (element) => text === undefined || element.textContent.trim() === text,
  );
  if (!found) throw new Error(`Nothing matches ${selector} ${text ?? ''}`);
  return found;
};
const key = async (root: Root, name: string): Promise<void> => {
  const init = { key: name, bubbles: true, composed: true, cancelable: true };
  root.activeElement?.dispatchEvent(new KeyboardEvent('keydown', init));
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

const popover = `
  <button data-t [cckPopoverTriggerFor]="popover">Open</button>
  <ng-template #popover>
    <cck-popover-content aria-label="Share"><button cckPopoverClose>Done</button></cck-popover-content>
  </ng-template>`;
const dialog = `
  <button data-t [cckDialogTriggerFor]="dialog">Open</button>
  <ng-template #dialog>
    <dialog cckDialogContent aria-label="Delete"><button cckDialogClose>Done</button></dialog>
  </ng-template>`;
const menu = `
  <button data-t [cckMenuTriggerFor]="menu">Open</button>
  <ng-template #menu>
    <cck-menu-content>
      <cck-menu-item>Edit</cck-menu-item>
      <cck-menu-sub-trigger [cckMenuTriggerFor]="sub">Share</cck-menu-sub-trigger>
      <ng-template #sub>
        <cck-menu-sub-content><cck-menu-item>Email</cck-menu-item></cck-menu-sub-content>
      </ng-template>
    </cck-menu-content>
  </ng-template>`;
const picker = '<cck-date-picker aria-label="Visit" locale="en-US" />';
const range = '<cck-date-range-picker aria-label="Trip" locale="en-US" />';

const cases: [string, string, ((root: Root) => Promise<void>)[]][] = [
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
  it.each(cases)('goes back to the trigger: %s', async (_name, template, steps) => {
    const root = await show(modes, template);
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
    const root = await show(modes, menu);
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
    const open = signal(false);
    const template = `<button>Opener</button>
      <ng-template cckDialog [open]="open()"><dialog cckDialogContent aria-label="Delete"><button>in</button></dialog></ng-template>`;
    const root = await show(modes, template, { open });
    const opener = find(root, 'button', 'Opener');
    opener.focus();
    open.set(true);
    await settle();
    expect(root.activeElement?.textContent).toBe('in');
    open.set(false);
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
    const asked = vi.fn(() => false);
    const content =
      name === 'Menu'
        ? '<cck-menu-content><cck-menu-item>Edit</cck-menu-item></cck-menu-content>'
        : '<cck-popover-content aria-label="Share"><button>in</button></cck-popover-content>';
    const root = await show(
      modes,
      `<button data-t [cck${name}TriggerFor]="overlay" [closePredicate]="asked">Open</button>
      <ng-template #overlay>${content}</ng-template>
      <button>after</button><button>next</button>`,
      { asked },
    );
    await press(find(root, '[data-t]'));
    await vi.waitFor(() => {
      expect(root.activeElement?.textContent.trim()).toBe(name === 'Menu' ? 'Edit' : 'in');
    });
    const element = find(root, '[role=dialog], [role=menu]');
    const guard = side === 'end' ? element.nextElementSibling : element.previousElementSibling;
    (guard as HTMLElement).focus();
    expect(root.activeElement?.textContent).toBe(to);
    await settle();
    expect(asked).toHaveBeenCalledOnce();
    find(root, 'button', 'next').focus();
    await settle();
    expect(asked).toHaveBeenCalledTimes(2);
  });
});
