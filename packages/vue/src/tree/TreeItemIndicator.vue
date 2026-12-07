<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { getTreeItemIndicatorProps, treeAnatomy } from '@cocokits/machines/tree';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { toTreeDomProps } from './tree-dom-props';
import { useTreeContext, useTreeItemContext } from './tree.context';
import type { TreeItemIndicatorProps } from './tree.types';

defineOptions({ name: 'CckTreeItemIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<TreeItemIndicatorProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The sign: an icon or a symbol. When not set, the part shows the icon its theme names, else the default
   * `chevron-down`.
   *
   * @example
   * <TreeItemIndicator><SvgIcon icon-name="chevron-right" /></TreeItemIndicator>
   */
  default?(): unknown;
}>();

const ctx = useTreeContext('TreeItemIndicator');
const item = useTreeItemContext('TreeItemIndicator');
const themeAttrs = useThemeAttrs(treeAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const iconName = usePartIcon(treeAnatomy.block, 'itemIndicator');
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
/** The content of the part: the author's, else its icon. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
const machine = computed(() =>
  toTreeDomProps(getTreeItemIndicatorProps(ctx.state.value, item.node(), item.own(), ctx.send)),
);
const bound = computed(() => mergeProps(themeAttrs.value.itemIndicator, attrs, machine.value));
const priorityAttrs = ['aria-hidden', 'hidden', 'data-expanded'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content" :priority-attrs="priorityAttrs">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
