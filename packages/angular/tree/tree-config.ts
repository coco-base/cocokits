import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { TreeNode, TreeNodeConfig } from '@cocokits/machines/tree';

/**
 * The configuration of every Tree below the provider. Give it with `provideCckTreeConfig()`, `CCK_TREE_CONFIG` or the
 * `tree` key of `provideCckConfig()`. An input on a Tree wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckTreeConfig {
  /**
   * Gives one node a tone, a disabled state or a description. The Tree calls it for each visible node.
   * @remarks A config cannot know the item type of your data, so its node is typed `TreeNode<unknown>`.
   * @defaultValue not set: no node gets a tone, a state or a description
   */
  readonly nodeConfig?: ((node: TreeNode) => TreeNodeConfig) | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Tree, app-wide. */
    tree?: CckTreeConfig | undefined;
  }
}

/**
 * The configuration of every Tree below the provider. A raw `useValue` is the whole config of this level; use `provideCckTreeConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TREE_CONFIG, useValue: { nodeConfig: (node) => ({ description: node.key }) } }]
 */
export const CCK_TREE_CONFIG: InjectionToken<CckTreeConfig | Signal<CckTreeConfig>> = new InjectionToken<
  CckTreeConfig | Signal<CckTreeConfig>
>('CCK_TREE_CONFIG');

/**
 * Gives the configuration to every Tree below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckTreeConfig({ nodeConfig: (node) => ({ disabled: node.level > 2 }) })]
 */
export function provideCckTreeConfig(config: CckTreeConfig | Signal<CckTreeConfig>): Provider {
  return provideComponentConfig(CCK_TREE_CONFIG, config);
}
