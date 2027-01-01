import { type Option, type RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { treeSizeDefaultMode, treeSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** The color of a Tree node: the text color, or the danger color. Also the target of the `tone` of `nodeConfig`. */
const TREE_ITEM_COLORS = ['default', 'danger'] as const;

/** The options of the Tree. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type TreeOptions = Readonly<{
  size: RootOption<typeof treeSizeModes>;
  /**
   * @cckValue default - The text color.
   * @cckValue danger - The danger color, for an action such as Delete.
   */
  color: Option<typeof TREE_ITEM_COLORS, readonly ['item']>;
  icons: { readonly itemIndicator: ThemeIconName; readonly itemCheckbox: ThemeIconName };
}>;

/** The options of the Tree. */
export const treeOptions: TreeOptions = {
  size: rootSize(treeSizeModes, treeSizeDefaultMode, 'Row height, padding, icon size and checkbox size of the nodes.'),
  color: {
    attrName: 'color',
    values: TREE_ITEM_COLORS,
    default: 'default',
    partNames: ['item'],
    description: 'Color of a node: the text color, or the danger color. The `tone` of `nodeConfig` sets it per node.',
  },
  icons: { itemIndicator: 'chevron-down', itemCheckbox: 'check' },
};
