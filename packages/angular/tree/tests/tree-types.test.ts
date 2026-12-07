import { describe, expect, it } from 'vitest';
import type { CckTree } from '../index';
import type { FileNode } from './fixtures';

type NodeItem<R> = R extends { nodes: () => readonly { item: infer I }[] } ? I : never;

describe('Tree types', () => {
  it('types the node item from the items of the tree', () => {
    const item: NodeItem<CckTree<FileNode>> = { id: 'a', name: 'a' };
    // @ts-expect-error A node item needs the `name` of the FileNode.
    const missing: NodeItem<CckTree<FileNode>> = { id: 'a' };
    expect(item.name).toBe('a');
    expect(missing).toBeDefined();
  });
});
