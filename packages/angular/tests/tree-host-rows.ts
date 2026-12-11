import { CckTreeImports } from '@cocokits/angular/tree';

const node = {
  key: 'a',
  item: 'a',
  level: 1,
  parentKey: null,
  posInSet: 1,
  setSize: 1,
  hasChildren: false,
  expanded: false,
  selected: false,
};
const treeProps = { items: ['a'], getKey: (item: string) => item, getChildren: () => null, node };
const treeMarkup = (attributes: string): string =>
  `<cck-tree aria-label="x" ${attributes} [items]="items" [getKey]="getKey" [getChildren]="getChildren"><cck-tree-item [node]="node" disabled expandable textValue="a" /></cck-tree>`;

/** The Tree rows of host-attributes.test.ts: the item needs a node and the root its items. */
export const treeRows = [
  {
    host: 'cck-tree',
    imports: CckTreeImports,
    markup: treeMarkup('selectionMode="multiple"'),
    props: treeProps,
    check: ['selectionmode', 'items', 'getkey', 'getchildren', 'nodeconfig', 'value', 'expandedkeys'],
  },
  {
    host: 'cck-tree-item',
    imports: CckTreeImports,
    markup: treeMarkup(''),
    props: treeProps,
    check: ['node', 'disabled', 'expandable', 'textvalue'],
  },
];
