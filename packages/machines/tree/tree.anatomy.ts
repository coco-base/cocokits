import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Tree anatomy: the root, one item for each visible node, the open / closed sign and the check box inside an item. */
export const treeAnatomy: Anatomy<
  'tree',
  {
    readonly root: AnatomyPart;
    readonly item: AnatomyPart;
    readonly itemIndicator: AnatomyPart;
    readonly itemCheckbox: AnatomyPart;
  }
> = defineAnatomy({
  block: 'tree',
  parts: {
    root: {
      name: 'Root',
      description:
        'Holds the data and works out the visible nodes. Role `tree`; it needs a name from `aria-label` or `aria-labelledby`.',
    },
    item: {
      name: 'Item',
      description:
        'One visible node, a direct child of the root. Role `treeitem`; the active node is the one tab stop. A disabled node is skipped by every key.',
    },
    itemIndicator: {
      name: 'Item indicator',
      description:
        "Decorative: the open / closed sign inside an item. A click on it opens or closes the node without selecting it. It is hidden while the node cannot open; it shows the author's content, else the theme's icon.",
    },
    itemCheckbox: {
      name: 'Item checkbox',
      description:
        "Decorative: the check box inside an item, hidden unless the selection is `multiple`. A click on it selects the node with the cascade and never opens or closes it. It shows the author's content, else the theme's icon while the node is selected and not indeterminate.",
    },
  },
});
