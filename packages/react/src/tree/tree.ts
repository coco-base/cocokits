import { TreeItem } from './tree-item';
import { TreeItemIndicator } from './tree-item-indicator';
import { TreeRoot } from './tree-root';
import type { TreeItemIndicatorProps, TreeItemProps, TreePart, TreeRootPart } from './tree.types';

/** The shape of the {@link Tree} namespace. */
interface TreeNamespace {
  readonly Root: TreeRootPart;
  readonly Item: TreePart<TreeItemProps>;
  readonly ItemIndicator: TreePart<TreeItemIndicatorProps>;
}

/**
 * The Tree parts as a namespace: `Tree.Root`, `Tree.Item` and `Tree.ItemIndicator`. A list of nested nodes that
 * open and close, for a file explorer, a nested navigation list or a category picker.
 */
export const Tree: TreeNamespace = {
  Root: TreeRoot,
  Item: TreeItem,
  ItemIndicator: TreeItemIndicator,
};
