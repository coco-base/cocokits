// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Fragment,
  Suspense,
  createCommentVNode,
  createTextVNode,
  createVNode,
  defineComponent,
  h,
  withCtx,
  type Component,
  type VNode,
} from 'vue';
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

/** The patch flag Vue gives a fragment that is the root of a dev render (`PatchFlags.DEV_ROOT_FRAGMENT`). */
const DEV_ROOT_FRAGMENT_FLAG = 2048;

/** A wrapper whose root is a dev root fragment: a comment and the part, as a template with a comment gives. */
const FragmentWrapper = defineComponent({
  inheritAttrs: false,
  setup:
    (_, { slots, attrs }) =>
    () =>
      createVNode(
        Fragment,
        null,
        [createCommentVNode('note'), h(MenuContent, attrs, () => slots.default?.())],
        DEV_ROOT_FRAGMENT_FLAG,
      ),
});

/** A wrapper whose root is a dev root fragment around another one, which holds the part. */
const NestedFragmentWrapper = defineComponent({
  inheritAttrs: false,
  setup:
    (_, { slots, attrs }) =>
    () =>
      createVNode(
        Fragment,
        null,
        [
          createVNode(
            Fragment,
            null,
            [createCommentVNode('note'), h(MenuContent, attrs, () => slots.default?.())],
            DEV_ROOT_FRAGMENT_FLAG,
          ),
        ],
        DEV_ROOT_FRAGMENT_FLAG,
      ),
});

/** A wrapper whose root is a `Suspense` that holds the part. */
const SuspenseWrapper = defineComponent({
  inheritAttrs: false,
  setup:
    (_, { slots, attrs }) =>
    () =>
      h(Suspense, null, { default: () => h(MenuContent, attrs, () => slots.default?.()) }),
});

const mine = { class: 'options' };
const item = (): VNode => part(MenuItem, null, () => 'Edit');

/** One row per part: the part, open, inside the parts that hold it, with the author's class `options`. */
const rows: readonly { partName: string; build: () => VNode }[] = [
  {
    partName: 'DialogContent',
    build: () =>
      part(DialogRoot, { open: true }, () => [
        part(DialogTrigger, null, () => 'Open'),
        part(DialogContent, mine, () => 'text'),
      ]),
  },
  {
    partName: 'MenuContent',
    build: () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(MenuContent, mine, () => item()),
      ]),
  },
  {
    partName: 'MenuContent through a single-root wrapper',
    build: () =>
      part(MenuRoot, { open: true }, () => [part(MenuTrigger, null, () => 'Open'), part(Wrapper, mine, () => item())]),
  },
  {
    partName: 'MenuContent through a root fragment',
    build: () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(FragmentWrapper, mine, () => item()),
      ]),
  },
  {
    partName: 'MenuContent through a root fragment in a root fragment',
    build: () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(NestedFragmentWrapper, mine, () => item()),
      ]),
  },
  {
    partName: 'MenuContent through a Suspense root',
    build: () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(SuspenseWrapper, mine, () => item()),
      ]),
  },
  {
    partName: 'MenuSubContent',
    build: () =>
      part(MenuRoot, { open: true }, () => [
        part(MenuTrigger, null, () => 'Open'),
        part(MenuContent, null, () =>
          part(MenuSub, { open: true }, () => [
            part(MenuSubTrigger, null, () => 'More'),
            part(MenuSubContent, mine, () => item()),
          ]),
        ),
      ]),
  },
  {
    partName: 'PopoverContent',
    build: () =>
      part(PopoverRoot, { open: true }, () => [
        part(PopoverTrigger, null, () => 'Open'),
        part(PopoverContent, { ...mine, 'aria-label': 'Share' }, () => 'text'),
      ]),
  },
  {
    partName: 'SelectContent',
    build: () =>
      part(SelectRoot, { open: true }, () => [
        part(SelectTrigger, { 'aria-label': 'Dish' }, () => []),
        part(SelectContent, mine, () => part(SelectItem as Component, { value: 'a' }, () => 'A')),
      ]),
  },
  {
    partName: 'TooltipContent',
    build: () =>
      part(TooltipRoot, { open: true }, () => [
        part(TooltipTrigger, { 'aria-label': 'Copy' }, () => 'Copy'),
        part(TooltipContent, mine, () => 'Copy the link'),
      ]),
  },
];

/** An owner as a compiled `<style scoped>` SFC is: `__scopeId` and the slots in `withCtx`. */
function scopedOwner(build: () => VNode): Component {
  return defineComponent({
    __scopeId: 'data-v-owner',
    setup: () => () => build(),
  } as object);
}

describe('the scope attribute of the author on overlay content', () => {
  it.each(rows)('$partName carries the data-v attribute of a scoped owner', async ({ build }) => {
    render(scopedOwner(build));
    await waitFor(() => {
      expect(document.querySelector('.options')).not.toBeNull();
    });
    expect(document.querySelector('.options')?.hasAttribute('data-v-owner')).toBe(true);
  });

  it('adds none when the owner is not scoped', async () => {
    const build = rows.find((row) => row.partName === 'PopoverContent')?.build;
    if (!build) throw new Error('No popover row');
    render(defineComponent({ setup: () => build }));
    await waitFor(() => {
      expect(document.querySelector('.options')).not.toBeNull();
    });
    const names = [...(document.querySelector('.options')?.attributes ?? [])].map((attribute) => attribute.name);
    expect(names.filter((name) => name.startsWith('data-v-'))).toEqual([]);
  });
});
