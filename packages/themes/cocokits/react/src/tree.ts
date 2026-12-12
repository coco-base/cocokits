import { Tree as BaseTree } from '@cocokits/react/tree';
import { TreeItem, type TreeItemComponent } from './tree-item';
import { TreeRoot, type TreeRootComponent } from './tree-root';

/** The cocokits {@link Tree} parts: the themed `Root` and `Item`, and the base `ItemIndicator` and `ItemCheckbox`. */
interface TreeNamespace {
  readonly Root: TreeRootComponent;
  readonly Item: TreeItemComponent;
  readonly ItemIndicator: typeof BaseTree.ItemIndicator;
  readonly ItemCheckbox: typeof BaseTree.ItemCheckbox;
}

/**
 * The cocokits Tree as a namespace: the themed `Tree.Root` (it takes `size`) and `Tree.Item` (it takes `color`), and
 * the base `Tree.ItemIndicator` and `Tree.ItemCheckbox`, which the theme styles.
 */
export const Tree: TreeNamespace = {
  Root: TreeRoot,
  Item: TreeItem,
  ItemIndicator: BaseTree.ItemIndicator,
  ItemCheckbox: BaseTree.ItemCheckbox,
};
