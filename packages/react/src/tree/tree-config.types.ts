import type { TreeNode, TreeNodeConfig } from '@cocokits/machines/tree';

/**
 * The config of the Tree: the defaults that every Tree below a provider takes for the props it does not set. The key
 * means the same as the prop of the Root.
 */
export interface TreeConfig {
  /**
   * Gives one node a tone, a disabled state or a description. The tree calls it for each visible node.
   *
   * @remarks
   * A config cannot know the type of your items, so its node is typed `TreeNode<unknown>`.
   * @defaultValue not set: no node gets a tone, a state or a description
   */
  readonly nodeConfig?: ((node: TreeNode) => TreeNodeConfig) | undefined;
}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Tree, as the app-wide `tree` key. */
    readonly tree?: TreeConfig | undefined;
  }
}
