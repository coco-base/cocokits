import { afterEach, describe, expect, it, vi } from 'vitest';
import { flattenTree, treeCascades } from '../index';
import { getChildren, getKey, items, keys, nodesOf, type Item } from './fixtures';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('flattenTree', () => {
  it('lists only the root items while nothing is open', () => {
    expect(keys(nodesOf())).toEqual(['src', 'docs', 'readme']);
  });

  it('adds the children of an open root item after it', () => {
    expect(keys(nodesOf(['src']))).toEqual(['src', 'app', 'index', 'docs', 'readme']);
  });

  it('adds the children of a nested open node, deeply', () => {
    expect(keys(nodesOf(['src', 'app']))).toEqual(['src', 'app', 'main', 'util', 'index', 'docs', 'readme']);
  });

  it('reads no child of a closed node, also when its parent is open', () => {
    expect(keys(nodesOf(['app']))).toEqual(['src', 'docs', 'readme']);
  });

  it('gives every field of every node', () => {
    const nodes = nodesOf(['src', 'app'], ['main', 'ghost']);
    expect(nodes.map((node) => Object.fromEntries(Object.entries(node).filter(([name]) => name !== 'item')))).toEqual([
      {
        key: 'src',
        level: 1,
        parentKey: null,
        posInSet: 1,
        setSize: 3,
        hasChildren: true,
        expanded: true,
        selected: false,
        indeterminate: false,
      },
      {
        key: 'app',
        level: 2,
        parentKey: 'src',
        posInSet: 1,
        setSize: 2,
        hasChildren: true,
        expanded: true,
        selected: false,
        indeterminate: false,
      },
      {
        key: 'main',
        level: 3,
        parentKey: 'app',
        posInSet: 1,
        setSize: 2,
        hasChildren: false,
        expanded: false,
        selected: true,
        indeterminate: false,
      },
      {
        key: 'util',
        level: 3,
        parentKey: 'app',
        posInSet: 2,
        setSize: 2,
        hasChildren: false,
        expanded: false,
        selected: false,
        indeterminate: false,
      },
      {
        key: 'index',
        level: 2,
        parentKey: 'src',
        posInSet: 2,
        setSize: 2,
        hasChildren: false,
        expanded: false,
        selected: false,
        indeterminate: false,
      },
      {
        key: 'docs',
        level: 1,
        parentKey: null,
        posInSet: 2,
        setSize: 3,
        hasChildren: false,
        expanded: false,
        selected: false,
        indeterminate: false,
      },
      {
        key: 'readme',
        level: 1,
        parentKey: null,
        posInSet: 3,
        setSize: 3,
        hasChildren: false,
        expanded: false,
        selected: false,
        indeterminate: false,
      },
    ]);
    expect(nodes[0]?.item).toBe(items[0]);
  });

  it('treats null, undefined and an empty list of children as no children, also while open', () => {
    const odd: Item[] = [{ id: 'a', children: null }, { id: 'b' }, { id: 'c', children: [] }];
    const nodes = flattenTree(odd, { getKey, getChildren, expandedKeys: ['a', 'b', 'c'], value: [] });
    expect(nodes.map((node) => [node.key, node.hasChildren, node.expanded])).toEqual([
      ['a', false, true],
      ['b', false, true],
      ['c', false, true],
    ]);
  });

  it('ignores a key no node has and changes no input', () => {
    const frozen = structuredClone(items);
    const expandedKeys = Object.freeze(['nothing']);
    const value = Object.freeze(['nothing']);
    expect(keys(flattenTree(frozen, { getKey, getChildren, expandedKeys, value }))).toEqual(['src', 'docs', 'readme']);
    expect(frozen).toEqual(items);
  });

  describe('a key that occurs twice', () => {
    it('leaves out a later leaf and logs one error', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const twice: Item[] = [{ id: 'a' }, { id: 'b' }, { id: 'a' }];
      expect(keys(flattenTree(twice, { getKey, getChildren, expandedKeys: [], value: [] }))).toEqual(['a', 'b']);
      expect(error).toHaveBeenCalledTimes(1);
      expect(error.mock.calls[0]?.[0]).toMatch(/^CocoKits:/);
    });

    it('leaves out a later open folder with its children, also when its key is open', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const twice: Item[] = [{ id: 'a' }, { id: 'b', children: [{ id: 'c' }] }, { id: 'a', children: [{ id: 'd' }] }];
      const read = vi.fn(getChildren);
      const nodes = flattenTree(twice, { getKey, getChildren: read, expandedKeys: ['a', 'b'], value: [] });
      expect(keys(nodes)).toEqual(['a', 'b', 'c']);
      expect(read).not.toHaveBeenCalledWith(twice[2]);
      expect(error).toHaveBeenCalledTimes(1);
    });

    it('logs nothing for unique keys', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      nodesOf(['src']);
      expect(error).not.toHaveBeenCalled();
    });
  });
});

describe('treeCascades', () => {
  it.each([
    ['multiple', true, false, true],
    ['multiple', false, true, true],
    ['multiple', false, false, false],
    ['multiple', undefined, undefined, false],
    ['single', true, true, false],
    ['none', true, true, false],
  ] as const)(
    '%s with propagate %s and bubble %s gives %s',
    (selectionMode, propagateSelect, bubbleSelect, expected) => {
      expect(treeCascades({ selectionMode, propagateSelect, bubbleSelect })).toBe(expected);
    },
  );
});

describe('flattenTree indeterminate', () => {
  const read = (expandedKeys: string[], value: string[], cascade: boolean | undefined): string[] =>
    flattenTree(items, { getKey, getChildren, expandedKeys, value, cascade })
      .filter((node) => node.indeterminate)
      .map((node) => node.key);

  it('is false on every node without cascade', () => {
    expect(read(['src', 'app'], ['main'], undefined)).toEqual([]);
    expect(read(['src', 'app'], ['main'], false)).toEqual([]);
  });

  it('marks a node with some, not all, descendants in the value, also under a closed parent', () => {
    expect(read(['src', 'app'], ['main'], true)).toEqual(['src', 'app']);
    expect(read([], ['main'], true)).toEqual(['src']);
  });

  it('is false with none or all descendants selected, for a leaf and for a node without children', () => {
    expect(read(['src'], [], true)).toEqual([]);
    expect(read(['src'], ['app', 'main', 'util', 'index'], true)).toEqual([]);
    expect(read(['src'], ['src', 'docs', 'readme'], true)).toEqual([]);
  });

  it('does not count the later subtree of a duplicate key', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const twice: Item[] = [
      { id: 'a', children: [{ id: 'x' }] },
      { id: 'b', children: [{ id: 'a', children: [{ id: 'y' }] }] },
    ];
    const nodes = flattenTree(twice, { getKey, getChildren, expandedKeys: ['b'], value: ['y'], cascade: true });
    expect(nodes.filter((node) => node.indeterminate)).toEqual([]);
  });
});
