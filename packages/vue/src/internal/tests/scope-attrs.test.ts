// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, createTextVNode, h, withCtx, type Component, type VNode } from 'vue';
import { DialogContent, DialogRoot, DialogTrigger } from '../../dialog/index';
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '../../menu/index';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '../../popover/index';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger } from '../../select/index';
import { TooltipContent, TooltipRoot, TooltipTrigger } from '../../tooltip/index';
import { stubOverlayBrowser } from '../../select/tests/fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** A single-root component between the author and the part, as the theme's wrappers are. */
const Wrapper = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h(MenuContent, null, () => slots.default?.()),
});

/** A part whose slot is in `withCtx`, as a compiled template gives it, so its vnodes get the owner's scope id. */
function part(type: unknown, props: Record<string, unknown> | null, slot: () => VNode | VNode[] | string): VNode {
  const nodes = (): VNode[] => [slot()].flat().map((node) => (typeof node === 'string' ? createTextVNode(node) : node));
  return h(type as Component, props, { default: withCtx(nodes) });
}

const mine = { class: 'options' };
const item = (): VNode => part(MenuItem, null, () => 'Edit');

/** One row per part: the part, open, inside the parts that hold it, with the author's class `options`. */
const rows: readonly (readonly [string, () => VNode])[] = [
  [
    'DialogContent',
    () =>
      part(DialogRoot, { open: true }, () => [
        part(DialogTrigger, null, () => 'Open'),
        part(DialogContent, mine, () => 'text'),
      ]),
  ],
  [
    'MenuContent',
    () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(MenuContent, mine, () => item()),
      ]),
  ],
  [
    'MenuContent through a single-root wrapper',
    () =>
      part(MenuRoot, { open: true }, () => [part(MenuTrigger, null, () => 'Open'), part(Wrapper, mine, () => item())]),
  ],
  [
    'MenuSubContent',
    () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(MenuContent, null, () =>
          part(MenuSub, { open: true }, () => [
            part(MenuSubTrigger, null, () => 'More'),
            part(MenuSubContent, mine, () => item()),
          ]),
        ),
      ]),
  ],
  [
    'PopoverContent',
    () =>
      part(PopoverRoot, { open: true }, () => [
        part(PopoverTrigger, null, () => 'Open'),
        part(PopoverContent, { ...mine, 'aria-label': 'Share' }, () => 'text'),
      ]),
  ],
  [
    'SelectContent',
    () =>
      part(SelectRoot, { open: true }, () => [
        part(SelectTrigger, { 'aria-label': 'Dish' }, () => []),
        part(SelectContent, mine, () => part(SelectItem as Component, { value: 'a' }, () => 'A')),
      ]),
  ],
  [
    'TooltipContent',
    () =>
      part(TooltipRoot, { open: true }, () => [
        part(TooltipTrigger, { 'aria-label': 'Copy' }, () => 'Copy'),
        part(TooltipContent, mine, () => 'Copy the link'),
      ]),
  ],
];

/** An owner as a compiled `<style scoped>` SFC is: `__scopeId` and the slots in `withCtx`. */
function scopedOwner(build: () => VNode): Component {
  return defineComponent({
    __scopeId: 'data-v-owner',
    setup: () => () => build(),
  } as object);
}

describe('the scope attribute of the author on overlay content', () => {
  it.each(rows)('%s carries the data-v attribute of a scoped owner', async (_name, build) => {
    render(scopedOwner(build));
    await waitFor(() => {
      expect(document.querySelector('.options')).not.toBeNull();
    });
    expect(document.querySelector('.options')?.hasAttribute('data-v-owner')).toBe(true);
  });

  it('adds none when the owner is not scoped', async () => {
    const build = rows.find(([name]) => name === 'PopoverContent')?.[1];
    if (!build) throw new Error('No popover row');
    render(defineComponent({ setup: () => build }));
    await waitFor(() => {
      expect(document.querySelector('.options')).not.toBeNull();
    });
    const names = [...(document.querySelector('.options')?.attributes ?? [])].map((attribute) => attribute.name);
    expect(names.filter((name) => name.startsWith('data-v-'))).toEqual([]);
  });
});
