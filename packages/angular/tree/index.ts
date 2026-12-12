import { CckTree } from './tree';
import { CckTreeItem } from './tree-item';
import { CckTreeItemCheckbox } from './tree-item-checkbox';
import { CckTreeItemIndicator } from './tree-item-indicator';

export { CckTree } from './tree';
export { CckTreeItem } from './tree-item';
export { CckTreeItemCheckbox } from './tree-item-checkbox';
export { CckTreeItemIndicator } from './tree-item-indicator';
export { CCK_TREE_CONFIG, provideCckTreeConfig } from './tree-config';
export type { CckTreeConfig } from './tree-config';
export type { TreeChangeReason, TreeNode, TreeNodeConfig, TreeSelectionMode } from '@cocokits/machines/tree';

/**
 * Everything you need to write a Tree in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckTreeImports]
 */
export const CckTreeImports = [CckTree, CckTreeItem, CckTreeItemIndicator, CckTreeItemCheckbox] as const;
