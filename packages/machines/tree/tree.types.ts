import type { Typeahead } from '@cocokits/cdk/roving-focus';
import type { ItemConfig } from '@cocokits/shared';

/**
 * What a click or a key selects.
 *
 * @cckValue none - Nothing is selected.
 * @cckValue single - At most one node is selected.
 * @cckValue multiple - Each node is selected on its own.
 */
export type TreeSelectionMode = 'none' | 'single' | 'multiple';

/**
 * Why the value or the expanded keys changed.
 *
 * @cckValue user - The user clicked or pressed a key.
 */
export type TreeChangeReason = 'user';

/**
 * One visible node of the tree, as `flattenTree` returns it.
 *
 * @typeParam T - The type of the item the app gave.
 */
export interface TreeNode<T = unknown> {
  /** The key from `getKey`. */
  readonly key: string;
  /** The item the app gave. */
  readonly item: T;
  /** The depth, from 1 for a root item. */
  readonly level: number;
  /** The key of the parent node, `null` for a root item. */
  readonly parentKey: string | null;
  /** The position among its siblings, from 1. */
  readonly posInSet: number;
  /** The number of siblings, itself included. */
  readonly setSize: number;
  /** Whether `getChildren` returned at least one child. */
  readonly hasChildren: boolean;
  /** Whether the key is in the expanded keys. */
  readonly expanded: boolean;
  /** Whether the key is in the value. */
  readonly selected: boolean;
  /** Whether some, but not all, descendants in the data are in the value; only while the tree cascades. */
  readonly indeterminate: boolean;
}

/** What the `nodeConfig` function of the config returns for one node. */
export interface TreeNodeConfig extends ItemConfig {
  /** Disables the node, unless the item sets `disabled` itself. */
  readonly disabled?: boolean | undefined;
}

/** Input of `flattenTree`. */
export interface FlattenTreeOptions<T> {
  /** The unique key of an item. */
  readonly getKey: (item: T) => string;
  /** The children of an item; `null`, `undefined` and `[]` mean none. */
  readonly getChildren: (item: T) => readonly T[] | null | undefined;
  /** The keys of the open nodes. */
  readonly expandedKeys: readonly string[];
  /** The keys of the selected nodes. */
  readonly value: readonly string[];
  /** Whether the tree cascades, from `treeCascades`; it turns `indeterminate` on. */
  readonly cascade?: boolean | undefined;
}

/** What an item says of itself; it reaches the root when the item is created or mounted. */
export interface TreeItemFacts {
  /** The item's own `disabled`; it wins over `nodeConfig` while it is set. */
  readonly disabled?: boolean | undefined;
  /** The item's own `expandable`; it wins over `hasChildren` while it is set. */
  readonly expandable?: boolean | undefined;
  /** The text typeahead matches; when not set, `readText` is asked. */
  readonly textValue?: string | undefined;
}

/** Inputs of `getTreeProps`, `getTreeItemProps`, `transitionTree` and the helpers. */
export interface TreeState<T = unknown> {
  /** The id of the tree, from the adapter. Item ids are made from it. */
  readonly id: string;
  /** The visible nodes, from `flattenTree`. */
  readonly nodes: readonly TreeNode<T>[];
  /** @defaultValue 'none' */
  readonly selectionMode?: TreeSelectionMode | undefined;
  /** The selected keys. @defaultValue [] */
  readonly value?: readonly string[] | undefined;
  /** The open keys. @defaultValue [] */
  readonly expandedKeys?: readonly string[] | undefined;
  /** Selecting a node in `multiple` also selects its descendants. @defaultValue false */
  readonly propagateSelect?: boolean | undefined;
  /** Selecting a node in `multiple` also selects a parent whose children are all selected. @defaultValue false */
  readonly bubbleSelect?: boolean | undefined;
  /** The root items; the cascade reads the whole data from them, open or closed. */
  readonly items?: readonly T[] | undefined;
  /** The unique key of an item; with `items` and `getChildren` it lets the cascade read the data. */
  readonly getKey?: ((item: T) => string) | undefined;
  /** The children of an item; with `items` and `getKey` it lets the cascade read the data. */
  readonly getChildren?: ((item: T) => readonly T[] | null | undefined) | undefined;
  /** The config function of the node, from the config levels. */
  readonly nodeConfig?: ((node: TreeNode<T>) => TreeNodeConfig) | undefined;
  /** What the mounted items say of themselves, by key. */
  readonly itemFacts?: Readonly<Record<string, TreeItemFacts | undefined>> | undefined;
  /** The key of the node that last had focus. */
  readonly activeKey?: string | undefined;
  /**
   * The key of the tab stop, the one node with `tabindex="0"`. The adapter takes it from `resolveTreeTabStop` each
   * time it builds the state. When not set, no node is a tab stop.
   */
  readonly tabStop?: string | undefined;
  /** The text content of an item, read by the adapter when a search needs it; used when no `textValue` is set. */
  readonly readText?: ((key: string) => string) | undefined;
  /** The type-to-find buffer, from the cdk. */
  readonly typeahead?: Typeahead | undefined;
}

/** A node with every fact decided. */
export interface TreeEntry<T = unknown> {
  /** The node. */
  readonly node: TreeNode<T>;
  /** Whether the node is disabled. */
  readonly disabled: boolean;
  /** Whether the node can open. */
  readonly expandable: boolean;
  /** Whether the node is open: expandable and its key is in the expanded keys. */
  readonly expanded: boolean;
  /** Whether the node is selected: its key is in the value and the mode is not `none`. */
  readonly selected: boolean;
  /** Whether the node is indeterminate: its node says so. */
  readonly indeterminate: boolean;
}

/** The events the adapters send. */
export type TreeEvent =
  | {
      /** A click on an item, on its indicator or on its checkbox. */
      readonly type: 'ITEM.CLICK';
      readonly key: string;
      readonly target: 'item' | 'indicator' | 'checkbox';
    }
  | {
      /** Enter on an item. The adapter clicks the element, so the author's click handler runs. */
      readonly type: 'ITEM.ACTIVATE';
      readonly key: string;
      readonly event: Event;
    }
  | {
      /** Space on an item. */
      readonly type: 'ITEM.SELECT';
      readonly key: string;
      readonly event: Event;
    }
  | {
      /** ArrowRight on a closed expandable node. */
      readonly type: 'ITEM.EXPAND';
      readonly key: string;
      readonly event: Event;
    }
  | {
      /** ArrowLeft on an open node. */
      readonly type: 'ITEM.COLLAPSE';
      readonly key: string;
      readonly event: Event;
    }
  | {
      /** `*` on an item. */
      readonly type: 'ITEM.EXPAND_SIBLINGS';
      readonly key: string;
      readonly event: Event;
    }
  | {
      /** A key moved the focus to another node. */
      readonly type: 'FOCUS.MOVE';
      readonly key: string;
      readonly event: Event;
    }
  | {
      /** An item took focus. */
      readonly type: 'ITEM.FOCUS';
      readonly key: string;
    };

/** What the adapter does after an event; a missing member means nothing to do. */
export interface TreeTransition {
  /** Report these keys as the new value (reason `'user'`). */
  readonly value?: readonly string[];
  /** Report these keys as the new expanded keys (reason `'user'`). */
  readonly expandedKeys?: readonly string[];
  /** Focus the item of this key. */
  readonly focus?: string;
  /** Click the item element of this key (the key `Enter`). */
  readonly click?: string;
  /** Make this key the active node. */
  readonly active?: string;
}

/**
 * Where the focus goes after the tree changed under it.
 *
 * @cckValue none - The focus is not moved.
 * @cckValue item - Focus the item of `key`.
 * @cckValue root - Focus the root.
 */
export type TreeFocusTarget =
  { readonly kind: 'none' } | { readonly kind: 'item'; readonly key: string } | { readonly kind: 'root' };

/** The context of a key. */
export type TreeKeyContext =
  | 'Page'
  | 'Node'
  | 'Closed expandable node'
  | 'Open node'
  | 'Node that cannot open'
  | 'Closed node with a parent'
  | 'Closed node at the root level';

/** One handled key of the keymap. */
export interface TreeKeyBinding {
  /** `KeyboardEvent.key` values; empty for `typeahead`, which is any single printable character. */
  readonly keys: readonly string[];
  /** Where the key is pressed. */
  readonly context: TreeKeyContext;
  /** What the key does; `native` rows belong to the browser. */
  readonly intent:
    | 'native'
    | 'step'
    | 'edge'
    | 'expand'
    | 'enter-child'
    | 'none'
    | 'collapse'
    | 'parent'
    | 'activate'
    | 'select'
    | 'expand-siblings'
    | 'typeahead';
  /** The `key` of the matching row of the meta keyboard table; with `context` it names the row. */
  readonly row: string;
}

/** Props shared by every part. */
export interface TreePartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
}

/** Props of the root. */
export interface TreeRootProps extends TreePartProps {
  /** Always `'tree'`. */
  readonly role: 'tree';
  /** Always `-1`: a focus target only. */
  readonly tabIndex: -1;
  /** `'true'` in `multiple`; absent otherwise. */
  readonly 'aria-multiselectable'?: 'true' | undefined;
}

/** The inline style of an item: the depth, for the theme's indent. */
export interface TreeItemStyle {
  /** The level of the node, from 1. */
  readonly '--tree-level': string;
}

/** What an item says of itself while it renders; it wins over the registered facts. */
export type TreeItemOwn = Pick<TreeItemFacts, 'disabled' | 'expandable'>;

/** Props of one item. */
export interface TreeItemProps extends TreePartProps {
  /** `<root id>-item-<toIdSegment(key)>`. */
  readonly id: string;
  /** Always `'treeitem'`. */
  readonly role: 'treeitem';
  /** `0` on the tab stop, else `-1`. */
  readonly tabIndex: 0 | -1;
  /** The level, from 1. */
  readonly 'aria-level': number;
  /** The number of siblings. */
  readonly 'aria-setsize': number;
  /** The position among the siblings, from 1. */
  readonly 'aria-posinset': number;
  /** Present only while the node can open. */
  readonly 'aria-expanded'?: 'true' | 'false' | undefined;
  /** Present only while the mode is not `none`, the node is enabled and the tree does not cascade. */
  readonly 'aria-selected'?: 'true' | 'false' | undefined;
  /** Present only while the tree cascades, on every node, disabled ones included; never with `aria-selected`. */
  readonly 'aria-checked'?: 'mixed' | 'true' | 'false' | undefined;
  /** `'true'` while disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** The description of `nodeConfig`, when it gives one. */
  readonly 'aria-description'?: string | undefined;
  /** Present while the node can open. */
  readonly 'data-expandable'?: '' | undefined;
  /** Present while the node is open. */
  readonly 'data-expanded'?: '' | undefined;
  /** Present while the node is selected. */
  readonly 'data-selected'?: '' | undefined;
  /** Present while the node is disabled. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present while the node is indeterminate. */
  readonly 'data-indeterminate'?: '' | undefined;
  /** Writes `--tree-level`. */
  readonly style: TreeItemStyle;
  /** Sends `ITEM.CLICK` unless a consumer handler vetoed the click. */
  readonly onClick: (event: Event) => void;
  /** Sends `ITEM.FOCUS`. */
  readonly onFocus: (event: Event) => void;
  /**
   * Sends the event of a handled key, and ignores a key whose target is not the item element. The item element is
   * the event's `currentTarget`; an adapter whose events are delegated, so `currentTarget` is not the item, passes
   * the item element as `item`.
   */
  readonly onKeyDown: (event: KeyboardEvent, item?: EventTarget) => void;
}

/** Props of one item indicator. */
export interface TreeItemIndicatorProps extends TreePartProps {
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
  /** Native `hidden`, present while the node cannot open. */
  readonly hidden?: true | undefined;
  /** Present while the node is open. */
  readonly 'data-expanded'?: '' | undefined;
  /** Sends `ITEM.CLICK` for the indicator unless vetoed; the item's click handler is not reached. */
  readonly onClick: (event: Event) => void;
}

/** Props of one item checkbox. */
export interface TreeItemCheckboxProps extends TreePartProps {
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
  /** Native `hidden`, present while the mode is not `multiple`. */
  readonly hidden?: true | undefined;
  /** Present while the node is selected. */
  readonly 'data-selected'?: '' | undefined;
  /** Present while the node is indeterminate. */
  readonly 'data-indeterminate'?: '' | undefined;
  /** Sends `ITEM.CLICK` for the checkbox unless vetoed; the item's click handler is not reached. */
  readonly onClick: (event: Event) => void;
}
