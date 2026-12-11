'use client';

import { createContext, useContext, type Context } from 'react';
import type { TreeEvent, TreeItemFacts, TreeItemOwn, TreeNode, TreeState } from '@cocokits/machines/tree';

/** What the Root gives its items. */
export interface TreeContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: TreeState;
  /** Sends a machine event of an item. */
  readonly dispatch: (event: TreeEvent) => void;
  /** Records the DOM event that the next sent machine event comes from; the change details carry it. */
  readonly start: (origin: Event | null) => void;
  /** Tells the Root what an item says of itself; it is reported again when it changes. */
  readonly setFacts: (key: string, facts: TreeItemFacts) => void;
  /** Gives the Root the element of an item, or `null` when the item leaves. */
  readonly setElement: (key: string, element: HTMLElement | null) => void;
  /** Says which node has focus: the key, or `null` when the focus left the nodes. */
  readonly setFocused: (key: string | null) => void;
}

/** The context of the Root. */
export const TreeContext: Context<TreeContextValue | null> = createContext<TreeContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Tree.Item`.
 * @returns The context.
 * @throws When the part is not inside a `Tree.Root`.
 */
export function useTreeContext(part: string): TreeContextValue {
  const context = useContext(TreeContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Tree.Root>.`);
  return context;
}

/** What an Item gives its Indicator. */
export interface TreeItemContextValue {
  /** The node of the item. */
  readonly node: TreeNode;
  /** What the item says of itself while it renders. */
  readonly own: TreeItemOwn;
  /** Sends a machine event of the item. */
  readonly send: (event: TreeEvent) => void;
}

/** The context of an Item. */
export const TreeItemContext: Context<TreeItemContextValue | null> = createContext<TreeItemContextValue | null>(null);

/**
 * Reads the Item's context.
 *
 * @param part - The part that asks, for the error message.
 * @returns The context.
 * @throws When the part is not inside a `Tree.Item`.
 */
export function useTreeItemContext(part: string): TreeItemContextValue {
  const context = useContext(TreeItemContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Tree.Item>.`);
  return context;
}
