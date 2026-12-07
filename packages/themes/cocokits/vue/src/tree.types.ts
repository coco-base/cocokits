import type {
  TreeItemProps as BaseTreeItemProps,
  TreeNode,
  TreeRootProps as BaseTreeRootProps,
} from '@cocokits/vue/tree';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TreeOptions = CocokitsThemeConfig['components']['tree'];

/** The visible nodes of a tree, as the default slot of the root receives them. */
export type TreeNodeList<T> = readonly TreeNode<T>[];

/** The `size` values of the cocokits theme. */
export type TreeSize = TreeOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type TreeItemColor = TreeOptions['color']['values'][number];

/**
 * Props of the cocokits TreeRoot. It renders the base TreeRoot and supplies `size` to it, which renders `data-size`
 * on the root. The option resolves as own option, then `ThemeProvider` override, then config default; `null`
 * removes the attribute. Bind the selected keys with `v-model` and the open keys with `v-model:expanded-keys`; native
 * attributes and listeners fall through to the base.
 *
 * @example
 * <TreeRoot v-slot="{ nodes }" aria-label="Files" size="sm" :items="files" :get-key="getKey" :get-children="getChildren">
 *   <TreeItem v-for="node in nodes" :key="node.key" :node="node">{{ node.item.name }}</TreeItem>
 * </TreeRoot>
 * @cckPart root
 */
export interface TreeRootProps<T> extends BaseTreeRootProps<T> {
  /**
   * Height of the rows, size of the icons and of the text.
   */
  readonly size?: TreeSize | null | undefined;
}

/**
 * Props of the cocokits TreeItem. It renders the base TreeItem and supplies `color` to it, which renders
 * `data-color` on the item. The option resolves as the `tone` of the `nodeConfig` of the tree, then own option, then
 * `ThemeProvider` override, then config default; `null` removes the attribute. Native attributes and listeners fall
 * through to the base.
 *
 * @example
 * <TreeItem :node="node" color="danger">{{ node.item.name }}</TreeItem>
 * @cckPart item
 */
export interface TreeItemProps extends BaseTreeItemProps {
  /**
   * Color of the node: the text color, or the danger color for a node that cannot be used.
   */
  readonly color?: TreeItemColor | null | undefined;
}
