// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h, ref, type Component, type Ref, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogContent, DialogRoot, DialogTitle, DialogTrigger } from '../../dialog';
import { MenuContent, MenuItem, MenuRoot, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger } from '../../menu';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '../../popover';
import { settle, stubOverlayBrowser } from '../../select/tests/fixtures';
import { TooltipContent, TooltipRoot, TooltipTrigger } from '../../tooltip';
import { mountView } from './mount-helpers';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The two ways to put a Tooltip and an overlay on one element: the Tooltip trigger outside, or the overlay trigger. */
type Nesting = 'tooltip outside' | 'overlay outside';

/** One overlay: its views, and the id its content says the trigger has. */
interface Overlay {
  readonly name: string;
  /** The trigger part of the overlay. */
  readonly trigger: Component;
  /** The overlay around a trigger made by `trigger`, open while `open` is. */
  readonly view: (open: Ref<boolean>, trigger: (nesting: Nesting) => VNode, nesting: Nesting) => VNode;
  /** The id the open content takes the trigger to have. */
  readonly contentId: () => string | null | undefined;
}

const openProps = (open: Ref<boolean>): Record<string, unknown> => ({
  open: open.value,
  'onUpdate:open': (next: boolean) => (open.value = next),
});
const byRole = (role: string): HTMLElement | null => document.querySelector<HTMLElement>(`[role="${role}"]`);
const idFromContent = (): string | undefined =>
  document.querySelector('.cck-popover__content, .cck-dialog__content')?.id.replace('-content', '-trigger');

const overlays: readonly Overlay[] = [
  {
    name: 'Menu',
    trigger: MenuTrigger as Component,
    view: (open, trigger, nesting) =>
      h(MenuRoot, openProps(open), () => [
        trigger(nesting),
        h(MenuContent, null, () => h(MenuItem, null, () => 'Edit')),
      ]),
    contentId: () => byRole('menu')?.getAttribute('aria-labelledby'),
  },
  {
    name: 'Sub-menu',
    trigger: MenuSubTrigger as Component,
    view: (open, trigger, nesting) =>
      h(MenuRoot, { open: true }, () => [
        h(MenuTrigger, null, () => 'Actions'),
        h(MenuContent, null, () =>
          h(MenuSub, openProps(open), () => [
            trigger(nesting),
            h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
          ]),
        ),
      ]),
    contentId: () => document.querySelectorAll('[role="menu"]').item(1).getAttribute('aria-labelledby'),
  },
  {
    name: 'Popover',
    trigger: PopoverTrigger as Component,
    view: (open, trigger, nesting) =>
      h(PopoverRoot, openProps(open), () => [
        trigger(nesting),
        h(PopoverContent, { 'aria-label': 'Panel' }, () => 'Body'),
      ]),
    contentId: idFromContent,
  },
  {
    name: 'Dialog',
    trigger: DialogTrigger as Component,
    view: (open, trigger, nesting) =>
      h(DialogRoot, openProps(open), () => [
        trigger(nesting),
        h(DialogContent, null, () => h(DialogTitle, null, () => 'Panel')),
      ]),
    contentId: idFromContent,
  },
];

/** The trigger of an overlay with a Tooltip on the same element, in the order `nesting` says. */
function sharedTrigger(overlay: Overlay, tooltipOpen: Ref<boolean>): (nesting: Nesting) => VNode {
  return (nesting) =>
    h(TooltipRoot, { open: tooltipOpen.value }, () => [
      nesting === 'tooltip outside'
        ? h(TooltipTrigger, { asChild: true }, () => h(overlay.trigger, null, () => 'Actions'))
        : h(overlay.trigger, { asChild: true }, () => h(TooltipTrigger, null, () => 'Actions')),
      h(TooltipContent, null, () => 'Tip'),
    ]);
}

/** The overlay trigger the Tooltip shares: the first element with `aria-haspopup`, the last one in a sub-menu. */
function shared(overlay: Overlay): HTMLElement {
  const all = [...document.querySelectorAll<HTMLElement>('[aria-haspopup]')];
  const element = overlay.name === 'Sub-menu' ? all.at(-1) : all[0];
  if (!element) throw new Error('No overlay trigger.');
  return element;
}

describe.each(overlays)('A trigger shared by a Tooltip and a $name', (overlay) => {
  describe.each<Nesting>(['tooltip outside', 'overlay outside'])('with the %s', (nesting) => {
    it.each([
      { name: 'nothing shown', tooltipShown: false },
      { name: 'the tooltip shown', tooltipShown: true },
    ])('shows the overlay data-state and id with $name, closed and then open', async ({ tooltipShown }) => {
      const open = ref(false);
      const tooltipOpen = ref(tooltipShown);
      const trigger = sharedTrigger(overlay, tooltipOpen);
      mountView(() => overlay.view(open, trigger, nesting));
      await settle();
      const before = shared(overlay);
      const id = before.id;
      expect(before.getAttribute('data-state')).toBe('closed');
      expect(id).not.toBe('');
      expect(before.getAttribute('aria-describedby')).not.toBeNull();
      if (tooltipShown) {
        const tooltipId = document.querySelector('.cck-tooltip__content')?.id.replace('-content', '-trigger');
        expect(id).not.toBe(tooltipId);
      }
      open.value = true;
      await settle();
      const after = shared(overlay);
      expect(after.getAttribute('data-state')).toBe('open');
      expect(after.id).toBe(id);
      expect(overlay.contentId()).toBe(id);
      open.value = false;
      await settle();
      expect(shared(overlay).getAttribute('data-state')).toBe('closed');
    });
  });
});

describe('A Tooltip trigger with no overlay', () => {
  it('keeps its own data-state and id', async () => {
    const open = ref(true);
    mountView(() =>
      h(TooltipRoot, { open: open.value }, () => [
        h(TooltipTrigger, null, () => 'Actions'),
        h(TooltipContent, null, () => 'Tip'),
      ]),
    );
    await settle();
    const trigger = document.querySelector<HTMLElement>('.cck-tooltip__trigger');
    expect(trigger?.getAttribute('data-state')).toBe('open');
    expect(trigger?.id).toBe(document.querySelector('.cck-tooltip__content')?.id.replace('-content', '-trigger'));
  });
});
