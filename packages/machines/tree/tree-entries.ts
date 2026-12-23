import { toIdSegment } from '@cocokits/utils';
import type { TreeEntry, TreeItemOwn, TreeNode, TreeNodeConfig, TreeState } from './tree.types';

/**
 * The id of one item.
 *
 * @param id - The id of the tree, from the adapter.
 * @param key - The key of the node; it enters the id only through `toIdSegment`.
 * @returns `<id>-item-<segment>`.
 */
export function treeItemId(id: string, key: string): string {
  return `${id}-item-${toIdSegment(key)}`;
}

/**
 * The config of one node: what `nodeConfig` returns, or nothing.
 *
 * @param state - The tree state.
 * @param node - The node.
 * @returns The config; `{}` when the tree has no `nodeConfig`.
 */
export function getTreeNodeConfig<T>(state: TreeState<T>, node: TreeNode<T>): TreeNodeConfig {
  return state.nodeConfig?.(node) ?? {};
}

function configured<T>(state: TreeState<T>, node: TreeNode<T>, config: TreeNodeConfig | undefined): boolean {
  return (config ?? getTreeNodeConfig(state, node)).disabled ?? false;
}

/**
 * Decides the facts of one node. The item's own `disabled` and `expandable` win, whether `true` or `false`; when
 * unset, `nodeConfig` decides `disabled` and `hasChildren` decides `expandable`. Pure.
 *
 * @param state - The tree state.
 * @param node - The node.
 * @param own - What the item says of itself while it renders; the registered facts are used when it is left out.
 * @param config - The config of the node, when the caller already has it.
 * @returns The node with its facts.
 */
export function resolveTreeEntry<T>(
  state: TreeState<T>,
  node: TreeNode<T>,
  own?: TreeItemOwn,
  config?: TreeNodeConfig,
): TreeEntry<T> {
  const facts = state.itemFacts?.[node.key];
  const disabled = own?.disabled ?? facts?.disabled ?? configured(state, node, config);
  const expandable = own?.expandable ?? facts?.expandable ?? node.hasChildren;
  return {
    node,
    disabled,
    expandable,
    expanded: expandable && (state.expandedKeys ?? []).includes(node.key),
    selected: (state.selectionMode ?? 'none') !== 'none' && (state.value ?? []).includes(node.key),
    indeterminate: node.indeterminate,
  };
}

/**
 * The facts of every visible node, in order.
 *
 * @param state - The tree state.
 * @returns The entries.
 */
export function resolveTreeEntries<T>(state: TreeState<T>): TreeEntry<T>[] {
  return state.nodes.map((node) => resolveTreeEntry(state, node));
}

/**
 * Finds the one node that has `tabindex="0"`: the active node while it is in the list and enabled; else the first
 * selected node that is enabled; else the first enabled node. Pure, so a server and a browser agree.
 *
 * @param state - The tree state.
 * @returns The key, or `undefined` when no node is enabled.
 */
export function resolveTreeTabStop<T>(state: TreeState<T>): string | undefined {
  const enabled = (node: TreeNode<T>): boolean => !resolveTreeEntry(state, node).disabled;
  const selected = new Set((state.selectionMode ?? 'none') === 'none' ? [] : state.value);
  // `find` stops at the first enabled node, so only the nodes that can decide are resolved.
  return (
    state.nodes.find((node) => node.key === state.activeKey && enabled(node)) ??
    state.nodes.find((node) => selected.has(node.key) && enabled(node)) ??
    state.nodes.find(enabled)
  )?.key;
}
