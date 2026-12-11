import { resolveTreeEntries, resolveTreeTabStop } from './tree-entries';
import type { TreeFocusTarget, TreeNode, TreeState } from './tree.types';

/**
 * Decides where the focus goes after the tree changed. Rule: when the node that has focus leaves the list, the
 * focus moves to its nearest ancestor that is still in the list and enabled, else to the tab stop, else to the root.
 * In every other case the tree moves no focus. Pure.
 *
 * @param state - The tree state after the change.
 * @param previous - The visible nodes before the change; their parent keys give the ancestors of the focused node.
 * @param focusedKey - The key of the node that had focus before the change; leave it out when the focus was outside the tree.
 * @returns Where the focus goes.
 */
export function resolveTreeFocusTarget<T>(
  state: TreeState<T>,
  previous: readonly TreeNode<T>[],
  focusedKey: string | null | undefined,
): TreeFocusTarget {
  if (focusedKey === null || focusedKey === undefined) return { kind: 'none' };
  const entries = resolveTreeEntries(state);
  if (entries.some((entry) => entry.node.key === focusedKey)) return { kind: 'item', key: focusedKey };
  const enabled = new Set(entries.filter((entry) => !entry.disabled).map((entry) => entry.node.key));
  const parents = new Map(previous.map((node) => [node.key, node.parentKey]));
  let ancestor = parents.get(focusedKey) ?? null;
  while (ancestor !== null) {
    if (enabled.has(ancestor)) return { kind: 'item', key: ancestor };
    ancestor = parents.get(ancestor) ?? null;
  }
  const stop = resolveTreeTabStop(state);
  return stop === undefined ? { kind: 'root' } : { kind: 'item', key: stop };
}
