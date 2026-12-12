import { describe, expect, it } from 'vitest';
import { flattenTree, transitionTree, type TreeState } from '../index';

interface Row {
  id: string;
  children?: Row[];
}

/** A > (A1 > (A1a, A1b), A2), B. */
const rows: Row[] = [
  { id: 'A', children: [{ id: 'A1', children: [{ id: 'A1a' }, { id: 'A1b' }] }, { id: 'A2' }] },
  { id: 'B' },
];
const getKey = (row: Row): string => row.id;
const getChildren = (row: Row): Row[] | undefined => row.children;

function stateOf(
  value: readonly string[],
  over: Partial<TreeState<Row>> = {},
  expandedKeys: readonly string[] = ['A', 'A1'],
): TreeState<Row> {
  const cascade = over.selectionMode !== 'none' && (over.propagateSelect === true || over.bubbleSelect === true);
  return {
    id: 't',
    nodes: flattenTree(rows, { getKey, getChildren, expandedKeys, value, cascade }),
    expandedKeys,
    value,
    selectionMode: 'multiple',
    items: rows,
    getKey,
    getChildren,
    ...over,
  };
}

const click = (state: TreeState<Row>, key: string, target: 'item' | 'checkbox' = 'checkbox') =>
  transitionTree(state, { type: 'ITEM.CLICK', key, target });

describe('check strictly (both off)', () => {
  it('changes the key only', () => {
    expect(click(stateOf([]), 'A').value).toEqual(['A']);
    expect(click(stateOf(['A', 'A1']), 'A').value).toEqual(['A1']);
  });
});

describe('propagateSelect', () => {
  const on = { propagateSelect: true };
  it('adds the missing descendants in data order, and removes them all', () => {
    expect(click(stateOf(['A1a'], on), 'A').value).toEqual(['A1a', 'A', 'A1', 'A1b', 'A2']);
    expect(click(stateOf(['A', 'A1', 'A1a', 'A1b', 'A2'], on), 'A').value).toEqual([]);
  });
  it('leaves the parents alone', () => {
    expect(click(stateOf(['A', 'A1', 'A1a', 'A1b', 'A2'], on), 'A1a').value).toEqual(['A', 'A1', 'A1b', 'A2']);
    expect(click(stateOf([], on), 'A1a').value).toEqual(['A1a']);
  });
});

describe('bubbleSelect', () => {
  const on = { bubbleSelect: true };
  it('adds an ancestor when the last child is added, nearest first, up to the root', () => {
    expect(click(stateOf(['A1a', 'A2'], on), 'A1b').value).toEqual(['A1a', 'A2', 'A1b', 'A1', 'A']);
  });
  it('removes the ancestors when a child is removed', () => {
    expect(click(stateOf(['A', 'A1', 'A1a', 'A1b', 'A2'], on), 'A1a').value).toEqual(['A1b', 'A2']);
  });
  it('leaves the descendants alone', () => {
    expect(click(stateOf([], on), 'A').value).toEqual(['A']);
  });
});

describe('both on', () => {
  const both = { propagateSelect: true, bubbleSelect: true };
  it('follows the worked case', () => {
    const first = click(stateOf([], both), 'A').value;
    expect(first).toEqual(['A', 'A1', 'A1a', 'A1b', 'A2']);
    const second = click(stateOf(['A2'], both), 'A1').value;
    expect(second).toEqual(['A2', 'A1', 'A1a', 'A1b', 'A']);
    expect(click(stateOf(['A', 'A1', 'A1a', 'A1b', 'A2'], both), 'A1').value).toEqual(['A2']);
  });
  it('adds a grandchild and its parents while the others are in', () => {
    expect(click(stateOf(['A1a', 'A2'], both), 'A1b').value).toEqual(['A1a', 'A2', 'A1b', 'A1', 'A']);
  });
  it('changes a closed subtree and a disabled descendant', () => {
    const disabled = stateOf([], { ...both, nodeConfig: (node) => ({ disabled: node.key === 'A1a' }) });
    expect(click(disabled, 'A').value).toEqual(['A', 'A1', 'A1a', 'A1b', 'A2']);
  });
  it('does nothing extra in single and none', () => {
    expect(click(stateOf([], { ...both, selectionMode: 'single' }), 'A', 'item').value).toEqual(['A']);
    expect(click(stateOf([], { ...both, selectionMode: 'none' }), 'A', 'item').value).toBeUndefined();
  });
  it('gives the same value for Space and the checkbox, and no expandedKeys for the checkbox', () => {
    const state = stateOf([], both);
    const space = transitionTree(state, { type: 'ITEM.SELECT', key: 'A', event: new Event('keydown') });
    expect(space.value).toEqual(click(state, 'A').value);
    expect(click(state, 'A').expandedKeys).toBeUndefined();
    expect(click(state, 'A', 'item').expandedKeys).toEqual(['A1']);
  });
  it('ignores a disabled node and does not change its inputs', () => {
    const value = Object.freeze(['A2']);
    const state = stateOf(value, { ...both, nodeConfig: (node) => ({ disabled: node.key === 'A' }) });
    expect(click(state, 'A')).toEqual({});
    const frozen = stateOf(value, both);
    Object.freeze(frozen.nodes);
    expect(click(frozen, 'A1').value).toEqual(['A2', 'A1', 'A1a', 'A1b', 'A']);
    expect(value).toEqual(['A2']);
  });
  it('reads no data without items', () => {
    const rest = { ...stateOf([], both), items: undefined };
    expect(click(rest, 'A').value).toEqual(['A']);
  });
});
