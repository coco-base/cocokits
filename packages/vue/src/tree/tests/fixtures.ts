import { defineComponent, h, reactive, type Component } from 'vue';
import type { TreeNode, TreeNodeConfig, TreeSelectionMode } from '../index';
import { TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeRoot } from '../index';

export { mountView } from '../../internal/tests/mount-helpers';

/** One item of the test data. */
export interface FileNode {
  readonly id: string;
  readonly name: string;
  readonly locked?: boolean;
  readonly expandable?: boolean;
  readonly children?: readonly FileNode[];
}

/** Three levels: src > app > main, util; docs > guide; a locked file; a folder that loads later. */
export const files: readonly FileNode[] = [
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
  { id: 'docs', name: 'docs', children: [{ id: 'guide', name: 'guide.md' }] },
  { id: 'lock', name: 'lock.json', locked: true },
  { id: 'later', name: 'later', expandable: true },
];

export const getKey = (file: FileNode): string => file.id;
export const getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;

/** What a test changes while the tree is mounted. */
export interface TreeFixtureState {
  items: readonly FileNode[];
  mode: TreeSelectionMode;
  value: readonly string[];
  expanded: readonly string[];
  nodeConfig: ((node: TreeNode<FileNode>) => TreeNodeConfig) | undefined;
  /** Adds a `TreeItemCheckbox` to each item. */
  checkbox: boolean;
  /** Props of the root besides the model ones (`aria-label` is `Files` unless set here). */
  root: Record<string, unknown>;
}

/** A tree host: the state to drive it, the change events it saw and the component to mount. */
export interface TreeFixture {
  readonly state: TreeFixtureState;
  readonly log: string[];
  readonly Host: Component;
}

/**
 * A tree of {@link files} with both models bound, an item per node and a button after it.
 *
 * @param start - The start values of the state.
 * @returns The host and the state it reads.
 */
export function treeFixture(start: Partial<TreeFixtureState> = {}): TreeFixture {
  const state = reactive<TreeFixtureState>({
    items: files,
    mode: 'none',
    value: [],
    expanded: [],
    nodeConfig: undefined,
    checkbox: false,
    root: { 'aria-label': 'Files' },
    ...start,
  });
  const log: string[] = [];
  const Host = defineComponent({
    setup: () => () =>
      h('div', [
        h(
          TreeRoot<FileNode>,
          {
            ...state.root,
            items: state.items,
            getKey,
            getChildren,
            selectionMode: state.mode,
            nodeConfig: state.nodeConfig,
            modelValue: state.value,
            'onUpdate:modelValue': (keys: readonly string[]) => {
              log.push(`value ${keys.join()}`);
              state.value = keys;
            },
            expandedKeys: state.expanded,
            'onUpdate:expandedKeys': (keys: readonly string[]) => {
              log.push(`expanded ${keys.join()}`);
              state.expanded = keys;
            },
          },
          {
            default: ({ nodes }: { nodes: readonly TreeNode<FileNode>[] }) =>
              nodes.map((node) =>
                h(
                  TreeItem,
                  {
                    key: node.key,
                    node,
                    disabled: node.item.locked === true ? true : undefined,
                    expandable: node.item.expandable,
                  },
                  () => [h(TreeItemIndicator), state.checkbox ? h(TreeItemCheckbox) : undefined, node.item.name],
                ),
              ),
          },
        ),
        h('button', { type: 'button' }, 'outside'),
      ]),
  });
  return { state, log, Host };
}

/** The item element of a key. */
export function item(key: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[role="treeitem"][id$="-item-${key}"]`);
  if (!found) throw new Error(`No tree item ${key}`);
  return found;
}

/** The keys of the rendered items, in order. */
export function keys(): string[] {
  return [...document.querySelectorAll('[role="treeitem"]')].map((node) => node.id.replace(/^.*-item-/, ''));
}

/** The indicator element of an item. */
export function indicatorOf(key: string): HTMLElement {
  const found = item(key).querySelector<HTMLElement>('.cck-tree__item-indicator');
  if (!found) throw new Error(`No indicator in ${key}`);
  return found;
}

/** The checkbox element of an item. */
export function checkboxOf(key: string): HTMLElement {
  const found = item(key).querySelector<HTMLElement>('.cck-tree__item-checkbox');
  if (!found) throw new Error(`No checkbox in ${key}`);
  return found;
}
