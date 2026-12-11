// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { TreeItem, TreeItemIndicator, TreeRoot, type TreeNode } from '../index';
import { getChildren, getKey, item, mountView, type FileNode } from './fixtures';

afterEach(cleanup);

const items: readonly FileNode[] = [
  { id: 'a', name: '1 Alpha' },
  { id: 'b', name: '2 Beta' },
];

describe('Tree parts', () => {
  it('matches typeahead with textValue and renders as a list', async () => {
    mountView(() =>
      h(
        TreeRoot<FileNode>,
        { 'aria-label': 'Files', items, getKey, getChildren, as: 'ul' },
        {
          default: ({ nodes }: { nodes: readonly TreeNode<FileNode>[] }) =>
            nodes.map((node) =>
              h(
                TreeItem,
                { key: node.key, node, as: 'li', textValue: node.item.id === 'b' ? 'zeta' : undefined },
                () => [h(TreeItemIndicator), node.item.name],
              ),
            ),
        },
      ),
    );
    expect(document.querySelector('ul.cck-tree')?.getAttribute('role')).toBe('tree');
    expect(item('b').tagName).toBe('LI');
    item('a').focus();
    await userEvent.keyboard('z');
    expect(document.activeElement).toBe(item('b'));
  });

  it('throws outside a root', () => {
    expect(() => {
      mountView(() => h(TreeItemIndicator));
    }).toThrow(/TreeItemIndicator/);
  });

  it('shows own indicator content in place of the icon', () => {
    mountView(() =>
      h(
        TreeRoot<FileNode>,
        { 'aria-label': 'Files', items, getKey, getChildren },
        {
          default: ({ nodes }: { nodes: readonly TreeNode<FileNode>[] }) =>
            nodes.map((node) =>
              h(TreeItem, { key: node.key, node, expandable: true }, () => [
                h(TreeItemIndicator, null, () => 'v'),
                node.item.name,
              ]),
            ),
        },
      ),
    );
    const indicator = item('a').querySelector('.cck-tree__item-indicator');
    expect(indicator?.textContent).toBe('v');
    expect(indicator?.hasAttribute('hidden')).toBe(false);
  });
});
