// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { files, item, treeFixture } from './fixtures';

afterEach(cleanup);

type Start = Parameters<typeof treeFixture>[0];
type Change = (state: ReturnType<typeof treeFixture>['state']) => void;

const without = (id: string): typeof files =>
  files.map((own) => ({
    ...own,
    children: own.children
      ?.filter((child) => child.id !== id)
      .map((child) => ({ ...child, children: child.children?.filter((leaf) => leaf.id !== id) })),
  }));

const rows: readonly (readonly [string, Start, string, Change, string])[] = [
  ['the parent closes', { expanded: ['src'] }, 'index', (s) => (s.expanded = []), 'src'],
  ['the grandparent closes', { expanded: ['src', 'app'] }, 'main', (s) => (s.expanded = ['app']), 'src'],
  [
    'the parent is disabled and closes',
    { expanded: ['src', 'app'], nodeConfig: (node) => (node.key === 'app' ? { disabled: true } : {}) },
    'main',
    (s) => (s.expanded = ['src']),
    'src',
  ],
  ['the node is removed from its parent', { expanded: ['src'] }, 'index', (s) => (s.items = without('index')), 'src'],
  ['a root-level node is removed', {}, 'docs', (s) => (s.items = files.filter((own) => own.id !== 'docs')), 'src'],
  [
    'the node becomes disabled',
    { expanded: ['src'] },
    'index',
    (s) => (s.nodeConfig = (node) => (node.key === 'index' ? { disabled: true } : {})),
    'unchanged',
  ],
  ['other nodes are collapsed', { expanded: ['src', 'docs'] }, 'src', (s) => (s.expanded = ['src']), 'unchanged'],
  ['the last node goes away', {}, 'lock', (s) => (s.items = []), 'root'],
];

describe('Tree focus table', () => {
  it.each(rows)('when %s', async (_name, start, from, change, expected) => {
    const { Host, state } = treeFixture(start);
    render(Host);
    item(from).focus();
    expect(document.activeElement).toBe(item(from));
    change(state);
    await nextTick();
    await nextTick();
    if (expected === 'root') expect(document.activeElement).toBe(document.querySelector('.cck-tree'));
    else expect(document.activeElement).toBe(item(expected === 'unchanged' ? from : expected));
  });

  it('moves no focus while the focus is outside the tree', async () => {
    const { Host, state } = treeFixture({ expanded: ['src'] });
    render(Host);
    const outside = document.querySelector('button') as HTMLElement;
    outside.focus();
    state.expanded = [];
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(outside);
  });
});
