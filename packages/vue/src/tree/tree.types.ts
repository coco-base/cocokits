import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { TreeChangeReason, TreeNode, TreeNodeConfig, TreeSelectionMode } from '@cocokits/machines/tree';

export type { TreeChangeReason, TreeNode, TreeNodeConfig, TreeSelectionMode };

/**
 * The root of a tree: a list of nodes that open and close, such as a file explorer or a nested navigation. It
 * renders a `<div role="tree">`. You give it your data with `items`, `getKey` and `getChildren`, and it gives the
 * default slot the visible nodes as `nodes`.
 *
 * @remarks Write one `TreeItem` for each node with `v-for`. Name the tree with `aria-label` or `aria-labelledby`,
 * which fall through to the element. The arrow keys move between the nodes. ArrowRight and ArrowLeft open and close
 * them, and Home and End go to the ends. Enter clicks the node and Space selects it. The `*` key opens the
 * siblings. A typed character finds a node by its text. A tree needs at least one node, so show a message in
 * place of an empty tree.
 *
 * @example
 * <TreeRoot v-slot="{ nodes }" aria-label="Files" :items="files" :get-key="(file) => file.id" :get-children="(file) => file.children">
 *   <TreeItem v-for="node in nodes" :key="node.key" :node="node">
 *     <TreeItemIndicator /><TreeItemCheckbox />{{ node.item.name }}
 *   </TreeItem>
 * </TreeRoot>
 *
 * @typeParam T - The type of an item of your data.
 * @cckPart root
 */
export interface TreeRootProps<T> {
  /**
   * The root items of the tree. Each item can have children, which `getChildren` returns.
   *
   * @cckSemantic tree.items
   */
  readonly items: readonly T[];
  /**
   * Gives the key of an item. A key is unique in the whole tree and is a string.
   *
   * @cckSemantic tree.getKey
   */
  readonly getKey: (item: T) => string;
  /**
   * Gives the children of an item. Return `null`, `undefined` or an empty list for an item without children.
   *
   * @cckSemantic tree.getChildren
   */
  readonly getChildren: (item: T) => readonly T[] | null | undefined;
  /**
   * What a click or a key selects: nothing, at most one node or any number of nodes.
   *
   * @cckSemantic tree.selectionMode
   * @defaultValue 'none'
   */
  readonly selectionMode?: TreeSelectionMode | undefined;
  /**
   * The keys of the selected nodes, in both selection modes, bound with `v-model`. When not set, the tree keeps its
   * own list, which starts as `defaultValue`.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @cckSemantic tree.value
   * @cckParity Bound with `v-model`.
   * @defaultValue []
   */
  readonly modelValue?: readonly string[] | undefined;
  /**
   * Whether selecting a node also selects every node below it and unselecting it unselects them. It works in the
   * `multiple` mode only, and reads the whole data, closed and disabled nodes too. With both this and `bubbleSelect`
   * off, a node is checked on its own.
   *
   * @cckSemantic tree.propagateSelect
   * @defaultValue false
   */
  readonly propagateSelect?: boolean | undefined;
  /**
   * Whether a node is selected while all its children are, and a parent with some of them selected shows as
   * indeterminate. It works in the `multiple` mode only, and reads the whole data.
   *
   * @cckSemantic tree.bubbleSelect
   * @defaultValue false
   */
  readonly bubbleSelect?: boolean | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. The framework fills it. The component declares it so the
   * modifiers do not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a tree whose `v-model` is not bound. It is read once, when the tree is created. A bound
   * `modelValue` ignores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue []
   */
  readonly defaultValue?: readonly string[] | undefined;
  /**
   * The keys of the open nodes, bound with `v-model:expandedKeys`. A key no node has is kept as it is. When not
   * set, the tree keeps its own list, which starts as `defaultExpandedKeys`.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @cckSemantic tree.expandedKeys
   * @cckParity Bound with `v-model:expandedKeys`.
   * @cckDefaultDiffers When not set, the tree keeps its own list, which starts as `defaultExpandedKeys`.
   * @defaultValue []
   */
  readonly expandedKeys?: readonly string[] | undefined;
  /**
   * The modifiers of `v-model:expandedKeys`. The framework fills it. The component declares it so the modifiers do
   * not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly expandedKeysModifiers?: Record<string, true> | undefined;
  /**
   * The start keys of the open nodes of a tree whose `v-model:expandedKeys` is not bound. It is read once, when the
   * tree is created. A bound `expandedKeys` ignores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue []
   */
  readonly defaultExpandedKeys?: readonly string[] | undefined;
  /**
   * Gives one node a tone, a disabled state or a description. When not set, the Tree config gives the function.
   *
   * A `disabled` prop on the item wins over it. The `tone` is a value of the theme's `color` option for the item.
   *
   * @cckSemantic tree.nodeConfig
   */
  readonly nodeConfig?: ((node: TreeNode<T>) => TreeNodeConfig) | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The events of the TreeRoot.
 */
export interface TreeRootEmits {
  /**
   * Emits the new selected keys for `v-model` after a click or a key. A value written by the parent emits nothing.
   * It carries the new keys only, and no reason.
   *
   * @example
   * <TreeRoot :model-value="selected" @update:model-value="(keys) => (selected = keys)">...</TreeRoot>
   *
   * @cckSemantic tree.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries no reason.
   */
  'update:modelValue': [value: readonly string[]];
  /**
   * Emits the new open keys for `v-model:expandedKeys` after a click or a key. A value written by the parent emits
   * nothing. It carries the new keys only, and no reason.
   *
   * @example
   * <TreeRoot :expanded-keys="open" @update:expanded-keys="(keys) => (open = keys)">...</TreeRoot>
   *
   * @cckSemantic tree.expandedKeysChange
   * @cckParity The `update:expandedKeys` event is the only change event; it carries no reason.
   */
  'update:expandedKeys': [value: readonly string[]];
}

/**
 * One node of the tree, a `<div role="treeitem">`. Write one for each node of `nodes`, as a direct child of the
 * `TreeRoot`. Put the indicator and the text of the node inside it.
 *
 * A click on the node selects it by the selection mode, then opens or closes it when it can open. A disabled node
 * ignores clicks and keys. The tree makes the item focusable: one node is the tab stop and the arrow keys move the
 * focus between the others.
 *
 * @example
 * <TreeItem :node="node"><TreeItemIndicator />{{ node.item.name }}</TreeItem>
 *
 * @cckPart item
 */
export interface TreeItemProps {
  /**
   * The node of the list this element draws, one entry of the `nodes` of the root.
   *
   * @cckSemantic tree.item.node
   */
  readonly node: TreeNode;
  /**
   * Whether the node is disabled: the keys skip it and a click does nothing. When not set, the `nodeConfig` of the
   * tree decides.
   *
   * @cckSemantic tree.item.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the node can open, also while it has no children yet. A node that can open without children shows no
   * child until `getChildren` returns them: load them when the expanded keys change. When not set, a node can open
   * while it has children.
   *
   * @cckSemantic tree.item.expandable
   */
  readonly expandable?: boolean | undefined;
  /**
   * The text a typed character is matched with. When not set, the text content of the node is used.
   *
   * @cckSemantic tree.item.textValue
   */
  readonly textValue?: string | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The open and closed sign inside an item, a `<span>`. It is decorative: the keys act on the node. It is hidden
 * while the node cannot open.
 *
 * @remarks A click on it opens or closes the node and does not select it.
 *
 * @example
 * <TreeItemIndicator />
 *
 * @cckPart itemIndicator
 */
export interface TreeItemIndicatorProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The box inside an item that shows whether the node is selected, or partly selected when a node below it is, a
 * `<span aria-hidden="true">`. It is decorative: the item carries the state. It is hidden unless the root is in the
 * `multiple` mode.
 *
 * @remarks A click on it selects or unselects the node, with the cascade of the root, and never opens or closes it.
 * Leave it empty to draw the icon the theme names for it, else a check mark while the node is selected and
 * not indeterminate.
 *
 * @example
 * <TreeItemCheckbox />
 *
 * @cckPart itemCheckbox
 */
export interface TreeItemCheckboxProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}
