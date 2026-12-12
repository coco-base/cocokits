import type { ModelRef } from 'vue';
import type { TreeNode, TreeNodeConfig, TreeState } from '@cocokits/machines/tree';
import { useDefaultModel } from '../internal/use-default-model';
import type { TreeConfig } from './tree.config';
import type { TreeRootProps } from './tree.types';

const NONE: readonly string[] = [];

/** The props the two models read. */
type TreeModelProps = Pick<
  TreeRootProps<unknown>,
  'defaultExpandedKeys' | 'defaultValue' | 'expandedKeys' | 'modelValue'
>;

/**
 * The selected keys and the open keys of a tree as models. Each is bound with `v-model` or `v-model:expandedKeys`,
 * or kept by the tree when it is not bound. They live in a `.ts` file so that the generic `T` of the root keeps
 * its type for the compiler and the linter alike.
 *
 * @internal
 * @param props - The props of the TreeRoot.
 * @returns The two models.
 */
export function useTreeModels(props: Readonly<TreeModelProps>): {
  readonly value: ModelRef<readonly string[]>;
  readonly expandedKeys: ModelRef<readonly string[]>;
} {
  return {
    value: useDefaultModel(props, 'modelValue', props.defaultValue ?? NONE) as ModelRef<readonly string[]>,
    expandedKeys: useDefaultModel(props, 'expandedKeys', props.defaultExpandedKeys ?? NONE) as ModelRef<
      readonly string[]
    >,
  };
}

/**
 * The `nodeConfig` of the root as the config function of the Tree. A config cannot know the item type of the
 * data, so it is typed for a node of an unknown item; the root's own function takes the node of its `T`.
 *
 * @internal
 * @param nodeConfig - The `nodeConfig` prop of the root.
 * @returns The same function, typed for the config.
 */
export function toConfigFunction<T>(
  nodeConfig: ((node: TreeNode<T>) => TreeNodeConfig) | undefined,
): TreeConfig['nodeConfig'] {
  return nodeConfig as TreeConfig['nodeConfig'];
}

/**
 * The data of the root as the machine reads it for the cascade. The machine cannot know the item type, so the items
 * and the two functions are typed for an unknown item.
 *
 * @internal
 * @param props - The `items`, `getKey` and `getChildren` props of the root.
 * @returns The three facts for the machine state.
 */
export function toCascadeData<T>(
  props: Pick<TreeRootProps<T>, 'getChildren' | 'getKey' | 'items'>,
): Pick<TreeState, 'getChildren' | 'getKey' | 'items'> {
  const data = { items: props.items, getKey: props.getKey, getChildren: props.getChildren };
  return data as Pick<TreeState, 'getChildren' | 'getKey' | 'items'>;
}
