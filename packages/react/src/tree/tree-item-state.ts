import type { TreeEntry } from '@cocokits/machines/tree';
import type { TreeItemState } from './tree.types';

/**
 * The state that the function form of `render` receives on an Item, its indicator and its checkbox.
 *
 * @param entry - The facts of the node.
 * @returns The state.
 */
export function treeItemState({ expandable, expanded, selected, disabled, indeterminate }: TreeEntry): TreeItemState {
  return { expandable, expanded, selected, disabled, indeterminate };
}
