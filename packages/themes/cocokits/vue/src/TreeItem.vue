<script setup lang="ts">
import { TreeItem as BaseTreeItem } from '@cocokits/vue/tree';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { TreeItemProps } from './tree.types';

defineOptions({ name: 'TreeItem' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<TreeItemProps>(), {
  disabled: undefined,
  expandable: undefined,
  textValue: undefined,
  as: undefined,
  asChild: undefined,
  color: undefined,
});

defineSlots<{
  /** The content of the node: the indicator, an icon and the text. When not set, the node is empty. */
  default?(): unknown;
}>();

provideThemeOptions('tree', () => ({ color: props.color }));
</script>

<template>
  <BaseTreeItem
    :node="node"
    :disabled="disabled"
    :expandable="expandable"
    :text-value="textValue"
    :as="as"
    :as-child="asChild"
  >
    <slot />
  </BaseTreeItem>
</template>
