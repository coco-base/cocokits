'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { TreeConfig } from './tree-config.types';

/** The built-in config of the Tree: it sets nothing. */
const TREE_DEFAULTS = {} satisfies TreeConfig;

const { ConfigProvider, useConfig } = createComponentConfig('tree', TREE_DEFAULTS);

/**
 * Gives the `TreeConfig` keys, as props, to every Tree inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Tree win over it, and it wins over the app-wide `tree` key of `ConfigProvider`.
 *
 * @example
 * <TreeConfigProvider nodeConfig={(node) => ({ disabled: node.level > 2 })}>
 *   <Tree.Root aria-label="Files" items={files} getKey={(file) => file.id} getChildren={(file) => file.children}>
 *     {(nodes) => nodes.map((node) => <Tree.Item key={node.key} node={node}>{node.key}</Tree.Item>)}
 *   </Tree.Root>
 * </TreeConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const TreeConfigProvider: ComponentConfigProvider<TreeConfig> = ConfigProvider;

/** Reads the config of the Tree being rendered. @internal */
export const useTreeConfig: ComponentConfigTools<TreeConfig, never>['useConfig'] = useConfig;
