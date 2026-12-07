import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { TreeEvent, TreeItemFacts, TreeNode, TreeState } from '@cocokits/machines/tree';

/** What a TreeItem tells the root about itself: getters, so a change after mount is seen on the next read. */
export interface TreeItemRegistration {
  /** The node the item draws. */
  readonly node: () => TreeNode;
  /** What the item says of itself. */
  readonly facts: () => TreeItemFacts;
  /** The item element, `null` before it is mounted. */
  readonly element: () => HTMLElement | null;
}

/** What a TreeRoot gives its parts. */
export interface TreeContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: ComputedRef<TreeState>;
  /** Runs an event of an item through the machine and applies the result. */
  readonly send: (event: TreeEvent) => void;
  /** Registers a mounted item; returns the function that unregisters it. */
  readonly register: (item: TreeItemRegistration) => () => void;
  /** Remembers the item that took focus. */
  readonly focusItem: (item: TreeItemRegistration) => void;
  /** Forgets the item that lost focus, unless it left the document. */
  readonly blurItem: (item: TreeItemRegistration) => void;
}

/** Injection key of the tree context. Not exported from any entry point. */
export const TREE_KEY: InjectionKey<TreeContextValue> = Symbol('cck-tree');

/**
 * The context of the nearest TreeRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a TreeRoot.
 */
export function useTreeContext(part: string): TreeContextValue {
  const context = inject(TREE_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <TreeRoot>.`);
  return context;
}

/** What a TreeItem gives its indicator. */
export interface TreeItemContextValue {
  /** The node of the item. */
  readonly node: () => TreeNode;
  /** What the item says of itself, so the indicator reads the same facts. */
  readonly own: () => Pick<TreeItemFacts, 'disabled' | 'expandable'>;
}

/** Injection key of the item context. Not exported from any entry point. */
export const TREE_ITEM_KEY: InjectionKey<TreeItemContextValue> = Symbol('cck-tree-item');

/**
 * The context of the nearest TreeItem.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a TreeItem.
 */
export function useTreeItemContext(part: string): TreeItemContextValue {
  const context = inject(TREE_ITEM_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <TreeItem>.`);
  return context;
}
