import { screen } from '@testing-library/react';
import { StrictMode, type MouseEventHandler, type ReactElement } from 'react';
import { Tree, type TreeRootProps } from '../index';

/** The item type of the fixture. */
export interface FileItem {
  readonly id: string;
  readonly name: string;
  readonly locked?: boolean;
  readonly expandable?: boolean;
  readonly children?: readonly FileItem[];
}

/** Three levels, a locked file, an expandable folder without children and a folder that only holds a locked file. */
export const files: readonly FileItem[] = [
  {
    id: 'src',
    name: 'src',
    children: [
      {
        id: 'app',
        name: 'app',
        children: [
          { id: 'main', name: 'main.ts' },
          { id: 'util', name: 'util.ts' },
        ],
      },
      { id: 'index', name: 'index.ts' },
    ],
  },
  { id: 'docs', name: 'docs', children: [{ id: 'readme', name: 'readme.md' }] },
  { id: 'lazy', name: 'lazy', expandable: true },
  { id: 'locked', name: 'locked.txt', locked: true },
  { id: 'zeta', name: 'zeta.txt' },
];

export const getKey = (file: FileItem): string => file.id;
export const getChildren = (file: FileItem): readonly FileItem[] | undefined => file.children;

/** The props a test sets besides the data. */
export type ExampleProps = Partial<TreeRootProps<FileItem>> & {
  readonly strict?: boolean;
  /** Adds a `Tree.ItemCheckbox` to each item. */
  readonly checkbox?: boolean;
  readonly onItemClick?: MouseEventHandler<HTMLElement>;
};

/** The fixture tree between two buttons; each item shows its name and an indicator. */
export function Example({ strict = true, checkbox = false, onItemClick, ...root }: ExampleProps): ReactElement {
  const tree = (
    <>
      <button>before</button>
      <Tree.Root<FileItem> aria-label="Files" items={files} getKey={getKey} getChildren={getChildren} {...root}>
        {(nodes) =>
          nodes.map((node) => (
            <Tree.Item
              key={node.key}
              node={node}
              disabled={node.item.locked}
              expandable={node.item.expandable}
              data-testid={node.key}
              onClick={onItemClick}
            >
              <Tree.ItemIndicator data-testid={`indicator-${node.key}`} />
              {checkbox ? <Tree.ItemCheckbox data-testid={`checkbox-${node.key}`} /> : null}
              {node.item.name}
            </Tree.Item>
          ))
        }
      </Tree.Root>
      <button>after</button>
    </>
  );
  return strict ? <StrictMode>{tree}</StrictMode> : tree;
}

/** The item of a key. */
export const item = (key: string): HTMLElement => screen.getByTestId(key);

/** The indicator of a key. */
export const indicator = (key: string): HTMLElement => screen.getByTestId(`indicator-${key}`);

/** The checkbox of a key. */
export const checkbox = (key: string): HTMLElement => screen.getByTestId(`checkbox-${key}`);

/** The keys of the items, in order. */
export const keys = (): string[] => screen.queryAllByRole('treeitem').map((element) => element.dataset.testid ?? '');

/** The keys of the items that are selected. */
export const selectedKeys = (): string[] =>
  screen
    .queryAllByRole('treeitem')
    .filter((element) => element.getAttribute('aria-selected') === 'true')
    .map((element) => element.dataset.testid ?? '');
