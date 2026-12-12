import { indeterminateKeys } from './tree-cascade';
import type { FlattenTreeOptions, TreeNode } from './tree.types';

declare const process: { readonly env: { readonly NODE_ENV?: string } };

/** Whether development-only messages are logged; the expression stays in this form so bundlers replace it. */
function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}

/**
 * Works out the visible nodes of a tree: each root item, and after a node whose key is open its children, deeply.
 * Pure: no input is changed. A key that occurs twice logs one `CocoKits:` error in development; the later node is
 * left out with its whole subtree, and its children are not read. Keys in `expandedKeys` or `value` that no node
 * has are ignored. With `cascade`, one more walk of the whole data, closed subtrees too, marks each node with some
 * but not all of its descendants in the value as `indeterminate`.
 *
 * @param items - The root items.
 * @param options - How to read a key and the children, and the open and selected keys.
 * @returns The visible nodes in order.
 * @example
 * const nodes = flattenTree(files, { getKey: (f) => f.id, getChildren: (f) => f.children, expandedKeys: ['src'], value: [] });
 * console.log(nodes.map((node) => node.key));
 */
export function flattenTree<T>(items: readonly T[], options: FlattenTreeOptions<T>): TreeNode<T>[] {
  const open = new Set(options.expandedKeys);
  const selected = new Set(options.value);
  const mixed = options.cascade ? indeterminateKeys(items, options, options.value) : new Set<string>();
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  const nodes: TreeNode<T>[] = [];

  const visit = (siblings: readonly T[], level: number, parentKey: string | null): void => {
    const setSize = siblings.length;
    siblings.forEach((item, index) => {
      const key = options.getKey(item);
      if (seen.has(key)) {
        duplicates.add(key);
        return;
      }
      seen.add(key);
      const children = options.getChildren(item) ?? [];
      const expanded = open.has(key);
      nodes.push({
        key,
        item,
        level,
        parentKey,
        posInSet: index + 1,
        setSize,
        hasChildren: children.length > 0,
        expanded,
        selected: selected.has(key),
        indeterminate: mixed.has(key),
      });
      if (expanded) visit(children, level + 1, key);
    });
  };

  visit(items, 1, null);
  if (duplicates.size > 0 && isDevelopment()) {
    console.error(
      `CocoKits: the Tree has the key ${[...duplicates].map((key) => `"${key}"`).join(', ')} more than once. Every node needs a unique key; the later nodes are left out.`,
    );
  }
  return nodes;
}
