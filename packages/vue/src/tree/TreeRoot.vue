<script setup lang="ts" generic="T">
import { computed, mergeProps, provide, shallowRef, useAttrs, useId, useTemplateRef, watch } from 'vue';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import { createTypeahead } from '@cocokits/cdk/roving-focus';
import {
  flattenTree,
  getTreeProps,
  resolveTreeFocusTarget,
  resolveTreeTabStop,
  transitionTree,
  treeAnatomy,
  treeCascades,
  type TreeEvent,
  type TreeItemFacts,
  type TreeNode,
  type TreeState,
} from '@cocokits/machines/tree';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { toTreeDomProps } from './tree-dom-props';
import { useTreeConfig } from './tree.config';
import { TREE_KEY, type TreeItemRegistration } from './tree.context';
import { toCascadeData, toConfigFunction, useTreeModels } from './use-tree-models';
import type { TreeRootEmits, TreeRootProps } from './tree.types';

defineOptions({ name: 'CckTreeRoot', inheritAttrs: false });

const props = withDefaults(defineProps<TreeRootProps<T>>(), {
  selectionMode: 'none',
  propagateSelect: false,
  bubbleSelect: false,
  modelValue: undefined,
  defaultValue: undefined,
  expandedKeys: undefined,
  defaultExpandedKeys: undefined,
  // Unset, this takes the config of the Tree: a provider, the app-wide `tree` key, then no function.
  nodeConfig: undefined,
  as: 'div',
  asChild: false,
});
defineEmits<TreeRootEmits>();
defineSlots<{
  /**
   * The nodes: one `TreeItem` for each entry of `nodes`, written with `v-for`. When not set, the tree is empty.
   *
   * @example
   * <TreeRoot v-slot="{ nodes }" aria-label="Files" :items="files" :get-key="getKey" :get-children="getChildren">
   *   <TreeItem v-for="node in nodes" :key="node.key" :node="node"><TreeItemCheckbox />{{ node.item.name }}</TreeItem>
   * </TreeRoot>
   */
  default?(props: {
    /**
     * The visible nodes in order: each root item, and after an open node its children.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the list of the visible nodes.
     */
    nodes: readonly TreeNode<T>[];
  }): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(treeAnatomy);
const config = useTreeConfig(() => ({ nodeConfig: toConfigFunction(props.nodeConfig) }));
const models = useTreeModels(props);
const id = useId();
const rootRef = useTemplateRef('root');
const typeahead = createTypeahead();

const cascade = computed(() => treeCascades(props));

const nodes = computed(() =>
  flattenTree<T>(props.items, {
    getKey: props.getKey,
    getChildren: props.getChildren,
    expandedKeys: models.expandedKeys.value,
    value: models.value.value,
    cascade: cascade.value,
  }),
);

const activeKey = shallowRef<string | undefined>(undefined);
// The mounted items. Empty on the server and in the first client render, so the markup matches.
const registered = shallowRef<readonly TreeItemRegistration[]>([]);
let focused: { readonly key: string; readonly element: HTMLElement } | undefined;
let previousNodes: readonly TreeNode<T>[] = nodes.value;

const itemFacts = computed(() => {
  const facts: Record<string, TreeItemFacts> = {};
  for (const item of registered.value) facts[item.node().key] = item.facts();
  return facts;
});

function itemOf(key: string): TreeItemRegistration | undefined {
  return registered.value.find((item) => item.node().key === key);
}

const state = computed<TreeState>(() => {
  const base: TreeState = {
    id,
    nodes: nodes.value,
    selectionMode: props.selectionMode,
    value: models.value.value,
    propagateSelect: props.propagateSelect,
    bubbleSelect: props.bubbleSelect,
    ...toCascadeData(props),
    expandedKeys: models.expandedKeys.value,
    nodeConfig: config.value.nodeConfig,
    itemFacts: itemFacts.value,
    activeKey: activeKey.value,
    readText: (key) => itemOf(key)?.element()?.textContent.trim() ?? '',
    typeahead,
  };
  // Inside the computed, so a ref that `nodeConfig` reads moves the tab stop.
  return { ...base, tabStop: resolveTreeTabStop(base) };
});

/** Runs an event of an item through the machine: the value first, then the expanded keys, then focus and click. */
function send(event: TreeEvent): void {
  const result = transitionTree(state.value, event);
  if (result.active !== undefined) activeKey.value = result.active;
  if (result.value) models.value.value = result.value; // emits update:modelValue
  if (result.expandedKeys) models.expandedKeys.value = result.expandedKeys; // emits update:expandedKeys
  if (result.focus !== undefined) itemOf(result.focus)?.element()?.focus();
  if (result.click !== undefined) itemOf(result.click)?.element()?.click();
}

function register(item: TreeItemRegistration): () => void {
  registered.value = [...registered.value, item];
  return () => {
    registered.value = registered.value.filter((own) => own !== item);
  };
}

function focusItem(item: TreeItemRegistration): void {
  const element = item.element();
  if (element) focused = { key: item.node().key, element };
}

// An item that left the document keeps its place until the focus has followed it.
function blurItem(item: TreeItemRegistration): void {
  const element = item.element();
  if (element?.isConnected === true && focused?.element === element) focused = undefined;
}

// The focus table: when the focused node leaves the list, the focus moves to its nearest enabled ancestor, else to
// the tab stop, else to the root. Nothing else moves the focus.
watch(
  nodes,
  () => {
    const lost = focused && !focused.element.isConnected ? focused : undefined;
    if (lost) {
      focused = undefined;
      const target = resolveTreeFocusTarget(state.value, previousNodes, lost.key);
      if (target.kind === 'item') moveFocusInFrame(itemOf(target.key)?.element());
      else if (target.kind === 'root') moveFocusInFrame(rootElementOf(rootRef.value) as HTMLElement | null);
    }
    previousNodes = nodes.value;
  },
  { flush: 'post' },
);

useUnnamedWarning(
  'Tree',
  {
    get value() {
      return rootElementOf(rootRef.value);
    },
  },
  { fix: 'Add an aria-label, or an aria-labelledby that points to an element with text.' },
);

provide(TREE_KEY, { state, send, register, focusItem, blurItem });

const bound = computed(() => mergeProps(themeAttrs.value.root, attrs, toTreeDomProps(getTreeProps(state.value))));
const priorityAttrs = ['role', 'tabindex', 'aria-multiselectable'];
</script>

<template>
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot :nodes="nodes" />
  </Primitive>
</template>
