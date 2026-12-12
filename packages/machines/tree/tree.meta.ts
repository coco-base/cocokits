import type { ComponentMeta } from '@cocokits/shared';

/** Tree meta: data for tests and docs, never read at runtime. */
export const treeMeta: ComponentMeta<'root' | 'item' | 'itemIndicator' | 'itemCheckbox'> = {
  apg: 'https://www.w3.org/WAI/ARIA/apg/patterns/treeview/',
  dataAttrs: {
    root: [],
    item: ['data-expandable', 'data-expanded', 'data-selected', 'data-disabled', 'data-indeterminate'],
    itemIndicator: ['data-expanded'],
    itemCheckbox: ['data-selected', 'data-indeterminate'],
  },
  dataAttrDetails: {
    'data-expandable': { setWhen: 'The node can open: it has children, or its `expandable` is set.' },
    'data-expanded': {
      setWhen:
        'The node is expandable and its key is in the expanded keys. The indicator has it while its item has it.',
    },
    'data-selected': { setWhen: 'The key of the node is in the value and `selectionMode` is not `none`.' },
    'data-indeterminate': {
      setWhen:
        'The tree cascades (`multiple` with `propagateSelect` or `bubbleSelect`) and some, but not all, descendants of the node are in the value. The checkbox has it while its item has it.',
    },
    'data-disabled': { setWhen: 'The node is disabled. Every key skips it and a click does nothing.' },
  },
  roles: { root: 'tree', item: 'treeitem', itemIndicator: null, itemCheckbox: null },
  keyboard: [
    { key: 'Tab / Shift+Tab', context: 'Page', action: 'Moves into the tree on its tab stop and out of it.' },
    {
      key: 'ArrowDown / ArrowUp',
      context: 'Node',
      action: 'Focuses the next or previous enabled node of the list; stops at the ends.',
    },
    { key: 'Home / End', context: 'Node', action: 'Focuses the first or last enabled node of the list.' },
    { key: 'ArrowRight', context: 'Closed expandable node', action: 'Opens the node; focus stays.' },
    {
      key: 'ArrowRight',
      context: 'Open node',
      action: 'Focuses the first enabled child; nothing when the node has none.',
    },
    { key: 'ArrowRight', context: 'Node that cannot open', action: 'Nothing.' },
    { key: 'ArrowLeft', context: 'Open node', action: 'Closes the node; focus stays.' },
    {
      key: 'ArrowLeft',
      context: 'Closed node with a parent',
      action: 'Focuses the parent; nothing when the parent is disabled.',
    },
    { key: 'ArrowLeft', context: 'Closed node at the root level', action: 'Nothing.' },
    { key: 'Enter', context: 'Node', action: 'A click on the node: selects by the mode, then opens or closes it.' },
    {
      key: 'Space',
      context: 'Node',
      action:
        'Selects the node in `single`, adds or removes it in `multiple` (with the descendants and parents when `propagateSelect` or `bubbleSelect` is on), nothing in `none`; never opens or closes. While a typeahead search runs it extends the search.',
    },
    {
      key: '*',
      context: 'Node',
      action: 'Opens every enabled, expandable node with the same parent, the node included; focus stays.',
    },
    {
      key: 'Printable character',
      context: 'Node',
      action: 'Focuses the next enabled node whose text starts with the typed text; a repeated character cycles.',
    },
  ],
  defaultElements: { root: 'div', item: 'div', itemIndicator: 'span', itemCheckbox: 'span' },
  form: 'None: the Tree is not a form control.',
};
