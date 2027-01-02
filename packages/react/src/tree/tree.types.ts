import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { ReasonChangeEvent } from '@cocokits/shared';
import type { TreeChangeReason, TreeNode, TreeNodeConfig, TreeSelectionMode } from '@cocokits/machines/tree';
import type { RenderProp } from '../internal/render-element';

export type { TreeChangeReason, TreeNode, TreeNodeConfig, TreeSelectionMode };

/** What `onValueChange` and `onExpandedKeysChange` receive besides the new keys: the `reason` and the `event`. */
export type TreeChangeDetails = ReasonChangeEvent<TreeChangeReason>;

/** The state of the Root that the function form of `render` receives. */
export interface TreeState {
  /** What a click or a key selects. */
  readonly selectionMode: TreeSelectionMode;
}

/** The state of one node that the function form of `render` receives, on the Item, its indicator and its checkbox. */
export interface TreeItemState {
  /** Whether the node can open. */
  readonly expandable: boolean;
  /** Whether the node is open. */
  readonly expanded: boolean;
  /** Whether the node is selected. */
  readonly selected: boolean;
  /** Whether the node is disabled. */
  readonly disabled: boolean;
  /** Whether some of the nodes below it are selected, but not all. Only a tree that cascades sets it. */
  readonly indeterminate: boolean;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface TreeRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-selected` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/**
 * Props of the {@link TreeRoot}. Native `div` props pass through.
 *
 * @typeParam T - The type of one item of `items`.
 */
export interface TreeRootProps<T = unknown> extends Omit<
  ComponentPropsWithRef<'div'>,
  'color' | 'children' | 'defaultValue' | 'dir'
> {
  /**
   * The items of the first level. Each one is a node; the nodes of open parents follow it.
   *
   * @cckSemantic tree.items
   */
  readonly items: readonly T[];
  /**
   * Gives the unique key of an item. The keys fill `value` and `expandedKeys`.
   *
   * @cckSemantic tree.getKey
   */
  readonly getKey: (item: T) => string;
  /**
   * Gives the children of an item. Return `null`, `undefined` or an empty list when it has none.
   *
   * @cckSemantic tree.getChildren
   */
  readonly getChildren: (item: T) => readonly T[] | null | undefined;
  /**
   * Draws the visible nodes. It receives them as one list, in order: write one `Tree.Item` for each node.
   *
   * When not set, the tree renders no node.
   *
   * @param nodes - The visible nodes, in order.
   * @example
   * <Tree.Root aria-label="Files" items={files} getKey={(file) => file.id} getChildren={(file) => file.children}>
   *   {(nodes) => nodes.map((node) => (
   *     <Tree.Item key={node.key} node={node}>
   *       <Tree.ItemIndicator />
   *       {node.item.name}
   *     </Tree.Item>
   *   ))}
   * </Tree.Root>
   * @cckSemantic tree.default
   * @cckParity The visible nodes reach the author as a function of the children.
   */
  readonly children?: ((nodes: readonly TreeNode<T>[]) => ReactNode) | undefined;
  /**
   * What a click or a key selects: nothing, one node or several nodes.
   *
   * @defaultValue 'none'
   * @cckSemantic tree.selectionMode
   */
  readonly selectionMode?: TreeSelectionMode | undefined;
  /**
   * The keys of the selected nodes. Setting it makes the selection controlled. If you do not update it after
   * `onValueChange`, the change still shows.
   *
   * When not set, the tree keeps its own selection, which starts as `defaultValue`.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @cckSemantic tree.value
   */
  readonly value?: readonly string[] | undefined;
  /**
   * The start selection of a tree that you do not control with `value`.
   *
   * When not set, no node is selected at the start.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: readonly string[] | undefined;
  /**
   * Called after the user selects or deselects a node with a click or a key. It receives the new keys and a details
   * object with the `reason` and the `event`.
   *
   * It is never called when you change `value` yourself.
   *
   * @example
   * <Tree.Root value={keys} onValueChange={(next) => setKeys(next)} ...>...</Tree.Root>
   * @cckSemantic tree.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: readonly string[], details: TreeChangeDetails) => void) | undefined;
  /**
   * Whether selecting a node also selects every node below it and unselecting it unselects them. It works in the
   * `multiple` mode only, and reads the whole data, closed and disabled nodes too. With both this and `bubbleSelect`
   * off, a node is checked on its own.
   *
   * @defaultValue false
   * @cckSemantic tree.propagateSelect
   */
  readonly propagateSelect?: boolean | undefined;
  /**
   * Whether a node is selected while all its children are, and a parent with some of them selected shows as
   * indeterminate. It works in the `multiple` mode only, and reads the whole data.
   *
   * @defaultValue false
   * @cckSemantic tree.bubbleSelect
   */
  readonly bubbleSelect?: boolean | undefined;
  /**
   * The keys of the open nodes. Setting it makes the open state controlled. If you do not update it after
   * `onExpandedKeysChange`, the change still shows.
   *
   * When not set, the tree keeps its own open nodes, which start as `defaultExpandedKeys`.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @cckDefaultDiffers When not set, the tree keeps its own open nodes, which start as `defaultExpandedKeys`.
   * @cckSemantic tree.expandedKeys
   */
  readonly expandedKeys?: readonly string[] | undefined;
  /**
   * The start open nodes of a tree that you do not control with `expandedKeys`.
   *
   * When not set, every node starts closed.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultExpandedKeys?: readonly string[] | undefined;
  /**
   * Called after the user opens or closes a node with a click or a key. It receives the new keys and a details
   * object with the `reason` and the `event`.
   *
   * It is never called when you change `expandedKeys` yourself. Load the children of a node here, then pass them in
   * `items`.
   *
   * @example
   * <Tree.Root expandedKeys={open} onExpandedKeysChange={(next) => setOpen(next)} ...>...</Tree.Root>
   * @cckSemantic tree.expandedKeysChange
   * @cckParity The change callback of this component.
   */
  readonly onExpandedKeysChange?: ((expandedKeys: readonly string[], details: TreeChangeDetails) => void) | undefined;
  /**
   * Gives one node a tone, a disabled state or a description. The tree calls it for each visible node.
   *
   * When not set, the value of the nearest `TreeConfigProvider` applies, then the app-wide `tree` config. Without
   * them, no node gets a tone, a state or a description.
   *
   * @cckSemantic tree.nodeConfig
   */
  readonly nodeConfig?: ((node: TreeNode<T>) => TreeNodeConfig) | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<TreeRenderProps, TreeState> | undefined;
}

/** Props of the {@link TreeItem}. Native `div` props pass through. */
export interface TreeItemProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The content of the node: a `Tree.ItemIndicator`, an icon and the text. When not set, the node is empty.
   *
   * @example
   * <Tree.Item node={node}>
   *   <Tree.ItemIndicator />
   *   {node.item.name}
   * </Tree.Item>
   * @cckSemantic tree.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The node of the list that this element draws. It comes from the function of the Root `children`.
   *
   * @cckSemantic tree.item.node
   * @cckParity The node is passed as a prop.
   */
  readonly node: TreeNode;
  /**
   * Whether the node is disabled. The user cannot select or open it, and every key skips it.
   *
   * When not set, the `disabled` of `nodeConfig` decides.
   *
   * @cckSemantic tree.item.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the node can open. Set it to `true` for a node whose children are not loaded yet.
   *
   * When not set, a node can open while it has children.
   *
   * @cckSemantic tree.item.expandable
   */
  readonly expandable?: boolean | undefined;
  /**
   * The text that typing a character looks for.
   *
   * When not set, the text content of the node.
   *
   * @cckSemantic tree.item.textValue
   */
  readonly textValue?: string | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<TreeRenderProps, TreeItemState> | undefined;
}

/** Props of the {@link TreeItemIndicator}. Native `span` props pass through. */
export interface TreeItemIndicatorProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The sign of the open and closed node. When not set, the icon of the theme, else a chevron.
   *
   * @example
   * <Tree.ItemIndicator />
   * @cckSemantic tree.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the node. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<TreeRenderProps, TreeItemState> | undefined;
}

/** Props of the {@link TreeItemCheckbox}. Native `span` props pass through. */
export interface TreeItemCheckboxProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The mark of a selected node. When not set, a selected node that is not indeterminate shows the icon of the
   * theme, else a check mark.
   *
   * @example
   * <Tree.ItemCheckbox />
   * @cckSemantic tree.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the node. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<TreeRenderProps, TreeItemState> | undefined;
}

/** A Tree part that is not generic: a function component with its `displayName`. */
export interface TreePart<P> {
  (props: P): ReactElement;
  displayName: string;
}

/** The Root: a function component generic over the item type, so `Tree.Root<FileItem>` names it. */
export interface TreeRootPart {
  <T>(props: TreeRootProps<T>): ReactElement;
  displayName: string;
}
