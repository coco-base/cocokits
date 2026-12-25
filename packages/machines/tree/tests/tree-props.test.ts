import { describe, expect, it, vi } from 'vitest';
import {
  flattenTree,
  getTreeItemCheckboxProps,
  getTreeItemIndicatorProps,
  getTreeItemProps,
  getTreeNodeConfig,
  getTreeProps,
  resolveTreeEntry,
  treeAnatomy,
  treeItemId,
  treeMeta,
  type TreeItemOwn,
  type TreeItemProps,
  type TreeState,
} from '../index';
import { getChildren, getKey, nodeOf, stateOf, type Item } from './fixtures';

const send = vi.fn();

/** `src` open with `app` open too; the tree cascades. */
const cascading = (value: string[], over: Partial<TreeState<Item>> = {}): TreeState<Item> =>
  stateOf({ expandedKeys: ['src', 'app'], value, selectionMode: 'multiple', bubbleSelect: true, ...over });

function itemProps(state: TreeState<Item>, key: string, own?: TreeItemOwn): TreeItemProps {
  const node = nodeOf(state, key);
  return getTreeItemProps(state, node, own, send);
}

const dataNames = (props: object): string[] =>
  Object.entries(props)
    .filter(([name, value]) => name.startsWith('data-') && value !== undefined)
    .map(([name]) => name)
    .sort();

describe('anatomy and meta', () => {
  it('has the four classes', () => {
    expect(treeAnatomy.classes).toMatchObject({
      root: 'cck-tree',
      item: 'cck-tree__item',
      itemIndicator: 'cck-tree__item-indicator',
      itemCheckbox: 'cck-tree__item-checkbox',
    });
    expect(Object.keys(treeAnatomy.classes)).toHaveLength(4);
  });

  it('declares every emitted data attribute, the roles and the default elements', () => {
    const state = cascading(['main']);
    const own = stateOf({ expandedKeys: ['src'], value: ['src'] });
    const all = new Set([
      ...dataNames(itemProps(own, 'src', { disabled: true })),
      ...dataNames(itemProps(state, 'app')),
      ...dataNames(itemProps(own, 'src')),
    ]);
    expect([...all].sort()).toEqual([...treeMeta.dataAttrs.item].sort());
    const boxes = ['app', 'main'].flatMap((key) =>
      dataNames(getTreeItemCheckboxProps(state, nodeOf(state, key), undefined, send)),
    );
    expect([...new Set(boxes)].sort()).toEqual([...treeMeta.dataAttrs.itemCheckbox].sort());
    expect(dataNames(getTreeItemIndicatorProps(state, nodeOf(state, 'src'), undefined, send))).toEqual([
      ...treeMeta.dataAttrs.itemIndicator,
    ]);
    expect(dataNames(getTreeProps(state))).toEqual([]);
    expect(treeMeta.roles).toEqual({ root: 'tree', item: 'treeitem', itemIndicator: null, itemCheckbox: null });
    expect(treeMeta.defaultElements).toEqual({ root: 'div', item: 'div', itemIndicator: 'span', itemCheckbox: 'span' });
  });
});

describe('root props', () => {
  it('has the role, a tabindex of -1 and the class', () => {
    expect(getTreeProps({})).toMatchObject({ class: 'cck-tree', role: 'tree', tabIndex: -1 });
  });

  it.each([
    ['none', undefined],
    ['single', undefined],
    ['multiple', 'true'],
  ] as const)('aria-multiselectable in %s is %s', (selectionMode, expected) => {
    expect(getTreeProps({ selectionMode })['aria-multiselectable']).toBe(expected);
  });
});

describe('item props', () => {
  const state = stateOf({ expandedKeys: ['src'], value: ['index'] });

  it('has the role, the class, the level, the size and the position', () => {
    expect(itemProps(state, 'index')).toMatchObject({
      class: 'cck-tree__item',
      role: 'treeitem',
      'aria-level': 2,
      'aria-setsize': 2,
      'aria-posinset': 2,
    });
  });

  it('writes the level as --tree-level', () => {
    expect(itemProps(state, 'index').style).toEqual({ '--tree-level': '2' });
  });

  it('has aria-expanded only on an expandable node', () => {
    expect(itemProps(state, 'readme')['aria-expanded']).toBeUndefined();
    expect(itemProps(state, 'app')['aria-expanded']).toBe('false');
    expect(itemProps(state, 'src')['aria-expanded']).toBe('true');
  });

  it('has aria-selected by the mode, the node and the state', () => {
    expect(itemProps(stateOf({ selectionMode: 'none' }), 'src')['aria-selected']).toBeUndefined();
    expect(itemProps(state, 'src')['aria-selected']).toBe('false');
    expect(itemProps(state, 'index')['aria-selected']).toBe('true');
    expect(itemProps(state, 'index', { disabled: true })['aria-selected']).toBeUndefined();
    expect(itemProps(stateOf({ selectionMode: 'multiple', value: ['src'] }), 'src')['aria-selected']).toBe('true');
  });

  it('has the four data attributes as facts', () => {
    expect(itemProps(state, 'src')).toMatchObject({ 'data-expandable': '', 'data-expanded': '' });
    expect(itemProps(state, 'src')['data-selected']).toBeUndefined();
    expect(itemProps(state, 'index')['data-selected']).toBe('');
    expect(itemProps(state, 'index')['data-expandable']).toBeUndefined();
    expect(itemProps(state, 'index', { disabled: true })).toMatchObject({
      'aria-disabled': 'true',
      'data-disabled': '',
    });
    expect(itemProps(stateOf({ selectionMode: 'none', value: ['src'] }), 'src')['data-selected']).toBeUndefined();
  });

  it('makes the id from the root id and the encoded key', () => {
    const odd = stateOf({ id: 'r' });
    expect(treeItemId('r', 'a b"c\'')).toBe('r-item-a_20_b_22_c_27_');
    expect(itemProps(odd, 'src').id).toBe('r-item-src');
  });

  it('puts the description of nodeConfig in aria-description', () => {
    const described = stateOf({ nodeConfig: (node) => (node.key === 'src' ? { description: 'Sources' } : {}) });
    expect(itemProps(described, 'src')['aria-description']).toBe('Sources');
    expect(itemProps(described, 'docs')['aria-description']).toBeUndefined();
  });
});

describe('disabled and expandable', () => {
  const config = (disabled?: boolean) => stateOf({ nodeConfig: () => ({ disabled }) });
  const entry = (state: TreeState<Item>, key: string, own?: TreeItemOwn) =>
    resolveTreeEntry(state, nodeOf(state, key), own);

  it.each([
    [true, undefined, true],
    [true, true, true],
    [true, false, false],
    [false, undefined, false],
    [false, true, true],
    [false, false, false],
  ])('nodeConfig %s and own disabled %s give %s', (fromConfig, own, expected) => {
    expect(entry(config(fromConfig), 'docs', own === undefined ? {} : { disabled: own }).disabled).toBe(expected);
    expect(dataNames(itemProps(config(fromConfig), 'docs', own === undefined ? undefined : { disabled: own }))).toEqual(
      expected ? ['data-disabled'] : [],
    );
  });

  it.each([
    ['src', true, undefined, true],
    ['src', true, false, false],
    ['src', true, true, true],
    ['docs', false, undefined, false],
    ['docs', false, true, true],
    ['docs', false, false, false],
  ])('%s with hasChildren %s and own expandable %s gives %s', (key, hasChildren, own, expected) => {
    const state = stateOf();
    expect(state.nodes.find((node) => node.key === key)?.hasChildren).toBe(hasChildren);
    expect(entry(state, key, own === undefined ? {} : { expandable: own }).expandable).toBe(expected);
    expect(itemProps(state, key, own === undefined ? {} : { expandable: own })['data-expandable']).toBe(
      expected ? '' : undefined,
    );
  });

  it('hands the node to nodeConfig', () => {
    const nodeConfig = vi.fn(() => ({}));
    const state = stateOf({ nodeConfig });
    getTreeNodeConfig(state, nodeOf(state, 'src'));
    expect(nodeConfig).toHaveBeenCalledWith(state.nodes[0]);
  });

  it('uses the registered facts of the root when the item gives none', () => {
    const state = stateOf({ itemFacts: { docs: { disabled: true, expandable: true } } });
    expect(entry(state, 'docs')).toMatchObject({ disabled: true, expandable: true });
  });

  it('shows an expandable node without children as open when its key is open', () => {
    const state = stateOf({ expandedKeys: ['docs'], itemFacts: { docs: { expandable: true } } });
    expect(itemProps(state, 'docs')).toMatchObject({ 'aria-expanded': 'true', 'data-expanded': '' });
  });
});

describe('tab stop of one state', () => {
  const flat: Item[] = Array.from({ length: 50 }, (_, index) => ({ id: `n${String(index)}` }));
  const counted = (locked: ReadonlySet<string>, over: Partial<TreeState<Item>> = {}) => {
    const nodeConfig = vi.fn((node: { key: string }) => ({ disabled: locked.has(node.key) }));
    const nodes = flattenTree(flat, { getKey, getChildren, expandedKeys: [], value: [] });
    // A new state on every call, as an adapter builds one when the data `nodeConfig` reads changes.
    const stops = (): string[] => {
      const state = stateOf({ items: flat, nodes, nodeConfig, ...over });
      return nodes.filter((node) => getTreeItemProps(state, node, undefined, send).tabIndex === 0).map((n) => n.key);
    };
    return { nodeConfig, stops };
  };
  const firstHalf = new Set(flat.slice(0, 25).map((item) => item.id));

  it.each([
    ['no active or selected node', {}, 'n0'],
    ['an active node', { activeKey: 'n40' }, 'n40'],
    ['a selected node', { value: ['n30'] }, 'n30'],
  ] as const)('calls nodeConfig at most twice an item with %s', (_name, over, stop) => {
    const { nodeConfig, stops } = counted(new Set(), over);
    expect(stops()).toEqual([stop]);
    expect(nodeConfig.mock.calls.length).toBeLessThanOrEqual(2 * flat.length);
  });

  it('stays linear when the first half is disabled', () => {
    const { nodeConfig, stops } = counted(firstHalf);
    expect(stops()).toEqual(['n25']);
    expect(nodeConfig.mock.calls.length).toBeLessThanOrEqual(3 * flat.length);
  });

  it('moves the tab stop when nodeConfig disables its node', () => {
    const locked = new Set<string>();
    const { stops } = counted(locked);
    expect(stops()).toEqual(['n0']);
    locked.add('n0');
    expect(stops()).toEqual(['n1']);
  });

  it('finds a tab stop when nodeConfig enables a node of a locked tree', () => {
    const locked = new Set(flat.map((item) => item.id));
    const { stops } = counted(locked);
    expect(stops()).toEqual([]);
    locked.delete('n3');
    expect(stops()).toEqual(['n3']);
  });

  it.each([
    ['the first node', {}, 'n0', 'n1'],
    ['a selected node', { value: ['n30'] }, 'n30', 'n0'],
    ['the active node', { activeKey: 'n40' }, 'n40', 'n0'],
  ] as const)('makes %s the tab stop again once nodeConfig enables it', (_name, over, stop, meanwhile) => {
    const locked = new Set<string>([stop]);
    const { stops } = counted(locked, over);
    expect(stops()).toEqual([meanwhile]);
    locked.delete(stop);
    expect(stops()).toEqual([stop]);
  });

  it.each([
    ['the node the state names', 'docs', ['docs']],
    ['no node without one', undefined, []],
  ])('gives tabindex 0 to %s, resolving no other node', (_name, tabStop, expected) => {
    const state = { ...stateOf(), tabStop };
    const stops = state.nodes.filter((node) => itemProps(state, node.key).tabIndex === 0).map((node) => node.key);
    expect(stops).toEqual(expected);
  });
});

describe('indicator props', () => {
  it('is decorative, hidden on a leaf and follows its node', () => {
    const state = stateOf({ expandedKeys: ['src'] });
    const props = (key: string) => getTreeItemIndicatorProps(state, nodeOf(state, key), undefined, send);
    expect(props('readme')).toMatchObject({ class: 'cck-tree__item-indicator', 'aria-hidden': 'true', hidden: true });
    expect(props('app').hidden).toBeUndefined();
    expect(props('app')['data-expanded']).toBeUndefined();
    expect(props('src')['data-expanded']).toBe('');
  });
});

describe('checkbox tree', () => {
  it('reports aria-checked mixed, true and false, never aria-selected, also on a disabled node', () => {
    const state = cascading(['main']);
    for (const key of ['src', 'app']) expect(itemProps(state, key)['aria-checked']).toBe('mixed');
    expect(itemProps(state, 'main')['aria-checked']).toBe('true');
    expect(itemProps(state, 'util', { disabled: true })).toMatchObject({
      'aria-checked': 'false',
      'aria-disabled': 'true',
    });
    expect(itemProps(state, 'main', { disabled: true })['aria-checked']).toBe('true');
    expect(itemProps(state, 'main')['aria-selected']).toBeUndefined();
    expect(itemProps(state, 'app')['data-indeterminate']).toBe('');
    expect(itemProps(state, 'main')['data-indeterminate']).toBeUndefined();
  });

  it('keeps aria-selected and no aria-checked when checking strictly', () => {
    const state = stateOf({ selectionMode: 'multiple', value: ['src'] });
    expect(itemProps(state, 'src')).toMatchObject({ 'aria-selected': 'true' });
    expect(itemProps(state, 'src')['aria-checked']).toBeUndefined();
    expect(itemProps(state, 'src', { disabled: true })['aria-selected']).toBeUndefined();
    expect(itemProps(state, 'src', { disabled: true })['aria-checked']).toBeUndefined();
  });

  it('does not cascade in single, whatever the props say', () => {
    const state = cascading(['main'], { selectionMode: 'single', propagateSelect: true });
    expect(itemProps(state, 'main')['aria-checked']).toBeUndefined();
  });

  it('has checkbox props: hidden outside multiple, the data attributes, a click that sends the target', () => {
    const state = cascading(['main']);
    const props = getTreeItemCheckboxProps(state, nodeOf(state, 'main'), undefined, send);
    expect(props).toMatchObject({ class: 'cck-tree__item-checkbox', 'aria-hidden': 'true', 'data-selected': '' });
    expect(props.hidden).toBeUndefined();
    const single = stateOf({ selectionMode: 'single' });
    expect(getTreeItemCheckboxProps(single, nodeOf(single, 'src'), undefined, send).hidden).toBe(true);
    send.mockClear();
    const click = new Event('click', { cancelable: true });
    props.onClick(click);
    itemProps(state, 'main').onClick(click);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: 'ITEM.CLICK', key: 'main', target: 'checkbox' });
    const vetoed = new Event('click', { cancelable: true });
    vetoed.preventDefault();
    send.mockClear();
    props.onClick(vetoed);
    expect(send).not.toHaveBeenCalled();
  });
});
