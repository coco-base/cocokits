<script setup lang="ts">
import { computed, mergeProps, onBeforeUnmount, onMounted, provide, useAttrs, useTemplateRef } from 'vue';
import {
  getTreeItemProps,
  getTreeNodeConfig,
  resolveTreeEntry,
  treeAnatomy,
  type TreeItemFacts,
} from '@cocokits/machines/tree';
import { Primitive, useItemThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import { toTreeDomProps } from './tree-dom-props';
import { TREE_ITEM_KEY, useTreeContext, type TreeItemRegistration } from './tree.context';
import type { TreeItemProps } from './tree.types';

defineOptions({ name: 'CckTreeItem', inheritAttrs: false });

const props = withDefaults(defineProps<TreeItemProps>(), {
  // Unset, these follow `nodeConfig` and `node.hasChildren`: `false` is not "not set".
  disabled: undefined,
  expandable: undefined,
  textValue: undefined,
  as: 'div',
  asChild: false,
});
defineSlots<{
  /**
   * The content of the node: the indicator, an icon and the text. When not set, the node is empty.
   *
   * @example
   * <TreeItem :node="node"><TreeItemIndicator />{{ node.item.name }}</TreeItem>
   */
  default?(): unknown;
}>();

const ctx = useTreeContext('TreeItem');
const attrs = useAttrs();
const itemTheme = useItemThemeAttrs(treeAnatomy);
const root = useTemplateRef('root');
const element = (): HTMLElement | null => rootElementOf(root.value) as HTMLElement | null;

/** What the item says of itself while it renders; it wins over the registered facts. */
const own = (): Pick<TreeItemFacts, 'disabled' | 'expandable'> => ({
  disabled: props.disabled,
  expandable: props.expandable,
});
const entry = computed(() => resolveTreeEntry(ctx.state.value, props.node, own()));
const machine = computed(() => {
  const dom = toTreeDomProps(getTreeItemProps(ctx.state.value, props.node, own(), ctx.send));
  // The author's own description wins over the one of `nodeConfig`.
  return { ...dom, 'aria-description': attrs['aria-description'] ?? dom['aria-description'] };
});
const tone = computed(() => getTreeNodeConfig(ctx.state.value, props.node).tone);

const registration: TreeItemRegistration = {
  node: () => props.node,
  facts: () => ({ disabled: props.disabled, expandable: props.expandable, textValue: props.textValue }),
  element,
};
provide(TREE_ITEM_KEY, { node: () => props.node, own });

let unregister: (() => void) | undefined;
onMounted(() => {
  unregister = ctx.register(registration);
});
onBeforeUnmount(() => {
  unregister?.();
  unregister = undefined;
});

const bound = computed(() =>
  mergeProps(
    itemTheme('item', { color: tone.value }),
    attrs,
    {
      onFocus: () => {
        ctx.focusItem(registration);
      },
      onBlur: () => {
        ctx.blurItem(registration);
      },
      // A disabled node takes no focus from the pointer.
      onMousedown: (event: MouseEvent) => {
        if (entry.value.disabled) event.preventDefault();
      },
    },
    machine.value,
  ),
);
const priorityAttrs = [
  'id',
  'role',
  'tabindex',
  'aria-level',
  'aria-setsize',
  'aria-posinset',
  'aria-expanded',
  'aria-selected',
  'aria-checked',
  'aria-disabled',
  'data-expandable',
  'data-expanded',
  'data-selected',
  'data-indeterminate',
  'data-disabled',
];
</script>

<template>
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
