<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { getTreeItemCheckboxProps, treeAnatomy } from '@cocokits/machines/tree';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { toTreeDomProps } from './tree-dom-props';
import { useTreeContext, useTreeItemContext } from './tree.context';
import type { TreeItemCheckboxProps } from './tree.types';

defineOptions({ name: 'CckTreeItemCheckbox', inheritAttrs: false });

const props = withDefaults(defineProps<TreeItemCheckboxProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The mark of a selected node: an icon or a symbol. When not set, the part shows the icon its theme names, else
   * the default `check`, while the node is selected and not indeterminate.
   *
   * @example
   * <TreeItemCheckbox><SvgIcon icon-name="check" /></TreeItemCheckbox>
   */
  default?(): unknown;
}>();

const ctx = useTreeContext('TreeItemCheckbox');
const item = useTreeItemContext('TreeItemCheckbox');
const themeAttrs = useThemeAttrs(treeAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const iconName = usePartIcon(treeAnatomy.block, 'itemCheckbox');
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const machine = computed(() =>
  toTreeDomProps(getTreeItemCheckboxProps(ctx.state.value, item.node(), item.own(), ctx.send)),
);
/** The content of the part: the author's, else the icon while the node is selected and not indeterminate. */
const content = (own: VNode[] | undefined): VNode[] =>
  partIconNodes(
    own,
    machine.value['data-selected'] !== undefined && machine.value['data-indeterminate'] === undefined
      ? h(SvgIcon, { iconName: iconName.value })
      : undefined,
  );
const bound = computed(() => mergeProps(themeAttrs.value.itemCheckbox, attrs, machine.value));
const priorityAttrs = ['aria-hidden', 'hidden', 'data-selected', 'data-indeterminate'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content" :priority-attrs="priorityAttrs">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
