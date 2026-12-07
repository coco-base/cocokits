import { createComponentConfig } from '@cocokits/vue-core';
import type { TreeNode, TreeNodeConfig } from '@cocokits/machines/tree';

/**
 * The defaults of every Tree below the provider. A prop of the `TreeRoot` wins over it, and it wins over the
 * app-wide `tree` key.
 */
export interface TreeConfig {
  /**
   * Gives one node a tone, a disabled state or a description. The Tree calls it for each visible node.
   *
   * A config cannot know the item type of your data, so its node is typed `TreeNode<unknown>`.
   *
   * @defaultValue not set: no node gets a tone, a state or a description
   */
  readonly nodeConfig?: ((node: TreeNode) => TreeNodeConfig) | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Tree. */
    readonly tree?: TreeConfig | undefined;
  }
}

const tree = createComponentConfig('tree', {});

/**
 * Sets the defaults of every Tree below the calling component. It merges over an outer call: the nearest value of
 * each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Tree).
 * @example
 * provideTreeConfig({ nodeConfig: (node) => ({ disabled: node.level > 2 }) });
 */
export const provideTreeConfig = tree.provideConfig;

/**
 * Resolves the config of one Tree: its own values, the providers, the app-wide `tree` key, the defaults.
 *
 * @internal
 */
export const useTreeConfig = tree.useConfig;
