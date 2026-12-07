import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { Host, type FileNode } from './fixtures';
import { item } from './queries';

type Change = (host: Host) => void;
const without = (id: string, list: readonly FileNode[]): FileNode[] =>
  list
    .filter((file) => file.id !== id)
    .map((file) => (file.children ? { ...file, children: without(id, file.children) } : file));

const open = ['src', 'app'];
const rows: readonly {
  readonly name: string;
  readonly start: string;
  readonly change: Change;
  readonly after: string;
}[] = [
  {
    name: 'a parent is closed',
    start: 'main',
    change: (host) => {
      host.expanded.set(['src']);
    },
    after: 'app',
  },
  {
    name: 'a grandparent is closed',
    start: 'main',
    change: (host) => {
      host.expanded.set([]);
    },
    after: 'src',
  },
  {
    name: 'a disabled parent is closed',
    start: 'main',
    change: (host) => {
      host.nodeConfig.set((node) => ({ disabled: node.key === 'app' }));
      host.expanded.set(['src']);
    },
    after: 'src',
  },
  {
    name: 'the node is removed',
    start: 'main',
    change: (host) => {
      host.items.set(without('main', host.items()));
    },
    after: 'app',
  },
  {
    name: 'a root node is removed',
    start: 'docs',
    change: (host) => {
      host.items.set(without('docs', host.items()));
    },
    after: 'src',
  },
  {
    name: 'the node is disabled',
    start: 'app',
    change: (host) => {
      host.nodeConfig.set((node) => ({ disabled: node.key === 'app' }));
    },
    after: 'app',
  },
  {
    name: 'other nodes are collapsed',
    start: 'app',
    change: (host) => {
      host.expanded.set(['src', 'app', 'docs']);
    },
    after: 'app',
  },
];

describe('Tree focus when nodes change', () => {
  it.each(rows)('$name', async ({ start, change, after }) => {
    const { fixture } = await render(Host);
    fixture.componentInstance.expanded.set(open);
    await fixture.whenStable();
    item(start).focus();
    change(fixture.componentInstance);
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(after));
  });

  it('moves no focus when the focus is outside the tree', async () => {
    const { fixture, container } = await render(Host);
    fixture.componentInstance.expanded.set(open);
    await fixture.whenStable();
    const outside = container.querySelector('button');
    outside?.focus();
    fixture.componentInstance.expanded.set([]);
    await fixture.whenStable();
    expect(document.activeElement).toBe(outside);
  });

  it('focuses the root when the last node goes', async () => {
    const { fixture, container } = await render(Host);
    fixture.componentInstance.items.set([{ id: 'one', name: 'one' }]);
    await fixture.whenStable();
    item('one').focus();
    fixture.componentInstance.items.set([]);
    await fixture.whenStable();
    expect(document.activeElement).toBe(container.querySelector('cck-tree'));
  });
});
