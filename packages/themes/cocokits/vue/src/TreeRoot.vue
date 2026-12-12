<script setup lang="ts" generic="T">
import { TreeRoot as BaseTreeRoot, type TreeNode, type TreeRootEmits } from '@cocokits/vue/tree';
import { provideThemeOptions } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import type { TreeRootProps } from './tree.types';

defineOptions({ name: 'TreeRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<TreeRootProps<T>>(), {
  selectionMode: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  expandedKeys: undefined,
  defaultExpandedKeys: undefined,
  nodeConfig: undefined,
  as: undefined,
  asChild: undefined,
  propagateSelect: undefined,
  bubbleSelect: undefined,
  size: undefined,
});
const emit = defineEmits<TreeRootEmits>();

defineSlots<{
  /** The nodes: one `TreeItem` for each entry of `nodes`, written with `v-for`. It receives `nodes`. */
  default?(props: {
    /**
     * The visible nodes in order: each root item, and after an open node its children.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the list of the visible nodes.
     * @remarks Slot prop: the list of the visible nodes.
     */
    nodes: readonly TreeNode<T>[];
  }): unknown;
}>();

// The base root decides between controlled, local state and the default values: it gets the models only as the consumer wrote them.
const models = forwardModels(props, {
  modelValue: (value: readonly string[]) => {
    emit('update:modelValue', value);
  },
  expandedKeys: (value: readonly string[]) => {
    emit('update:expandedKeys', value);
  },
});

provideThemeOptions('tree', () => ({ size: props.size }));
</script>

<template>
  <BaseTreeRoot
    v-bind="models()"
    :items="items"
    :get-key="getKey"
    :get-children="getChildren"
    :selection-mode="selectionMode"
    :propagate-select="propagateSelect"
    :bubble-select="bubbleSelect"
    :default-value="defaultValue"
    :default-expanded-keys="defaultExpandedKeys"
    :node-config="nodeConfig"
    :as="as"
    :as-child="asChild"
  >
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </BaseTreeRoot>
</template>
