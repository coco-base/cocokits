import { describe, expect, it, vi } from 'vitest';
import {
  getTreeItemIndicatorProps,
  getTreeItemProps,
  resolveTreeFocusTarget,
  resolveTreeTabStop,
  transitionTree,
  type TreeEvent,
  type TreeNode,
  type TreeSelectionMode,
  type TreeState,
} from '../index';
import { nodeOf, nodesOf, stateOf, type Item } from './fixtures';

const click = (key: string, target: 'item' | 'indicator' = 'item'): TreeEvent => ({ type: 'ITEM.CLICK', key, target });
const event = new Event('x');

describe('transitionTree: click', () => {
  const at = (
    selectionMode: TreeSelectionMode,
    value: string[],
    key: string,
    target: 'item' | 'indicator' = 'item',
    over = {},
  ) => transitionTree(stateOf({ selectionMode, value, expandedKeys: ['src'], ...over }), click(key, target));

  it.each([
    ['none', [], 'readme', {}],
    ['single', [], 'readme', { value: ['readme'] }],
    ['single', ['index'], 'readme', { value: ['readme'] }],
    ['single', ['readme'], 'readme', {}],
    ['multiple', ['index'], 'readme', { value: ['index', 'readme'] }],
    ['multiple', ['index', 'readme'], 'index', { value: ['readme'] }],
  ] as const)('a click on a leaf in %s with %j on %s', (mode, value, key, expected) => {
    expect(at(mode, [...value], key)).toEqual(expected);
  });

  it('selects and toggles an expandable node: opens a closed one and closes an open one', () => {
    expect(at('single', [], 'app')).toEqual({ value: ['app'], expandedKeys: ['src', 'app'] });
    expect(at('single', [], 'src')).toEqual({ value: ['src'], expandedKeys: [] });
    expect(at('none', [], 'src')).toEqual({ expandedKeys: [] });
  });

  it('toggles an expandable node without children', () => {
    const itemFacts = { docs: { expandable: true } };
    expect(at('none', [], 'docs', 'item', { itemFacts })).toEqual({ expandedKeys: ['src', 'docs'] });
  });

  it('a click on an indicator only toggles', () => {
    expect(at('multiple', [], 'app', 'indicator')).toEqual({ expandedKeys: ['src', 'app'] });
    expect(at('single', [], 'src', 'indicator')).toEqual({ expandedKeys: [] });
    expect(at('single', [], 'readme', 'indicator')).toEqual({});
  });

  it.each(['single', 'multiple'] as const)('a disabled node ignores every click in %s', (mode) => {
    const itemFacts = { src: { disabled: true } };
    expect(at(mode, [], 'src', 'item', { itemFacts })).toEqual({});
    expect(at(mode, [], 'src', 'indicator', { itemFacts })).toEqual({});
  });

  it('changes no input', () => {
    const state = stateOf({
      selectionMode: 'multiple',
      value: Object.freeze(['a']),
      expandedKeys: Object.freeze(['src']),
    });
    const frozen = structuredClone(state.nodes);
    transitionTree(state, click('src'));
    expect(state.nodes).toEqual(frozen);
    expect(state.value).toEqual(['a']);
    expect(state.expandedKeys).toEqual(['src']);
  });

  it('the item and indicator handlers send one click event each, the indicator never reaches the item', () => {
    const state = stateOf({ expandedKeys: ['src'] });
    const node = nodeOf(state, 'src');
    const send = vi.fn();
    const item = getTreeItemProps(state, node, undefined, send);
    const indicator = getTreeItemIndicatorProps(state, node, undefined, send);
    indicator.onClick(event);
    item.onClick(event);
    expect(send.mock.calls).toEqual([[{ type: 'ITEM.CLICK', key: 'src', target: 'indicator' }]]);
    item.onClick(new Event('y'));
    expect(send).toHaveBeenLastCalledWith({ type: 'ITEM.CLICK', key: 'src', target: 'item' });
    const vetoed = new Event('z', { cancelable: true });
    vetoed.preventDefault();
    item.onClick(vetoed);
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe('transitionTree: keys', () => {
  const state = stateOf({ expandedKeys: ['src'], value: ['index'], selectionMode: 'single' });
  const send = (type: TreeEvent['type'], key: string, over: Partial<TreeState<Item>> = {}) =>
    transitionTree({ ...state, ...over }, { type, key, event } as TreeEvent);

  it('Space selects and never toggles', () => {
    expect(send('ITEM.SELECT', 'app')).toEqual({ value: ['app'] });
    expect(send('ITEM.SELECT', 'index')).toEqual({});
    expect(send('ITEM.SELECT', 'app', { selectionMode: 'multiple', value: ['index'] })).toEqual({
      value: ['index', 'app'],
    });
    expect(send('ITEM.SELECT', 'index', { selectionMode: 'multiple', value: ['index'] })).toEqual({ value: [] });
    expect(send('ITEM.SELECT', 'app', { selectionMode: 'none' })).toEqual({});
  });

  it('Space does nothing on a disabled node', () => {
    expect(send('ITEM.SELECT', 'app', { itemFacts: { app: { disabled: true } } })).toEqual({});
  });

  it('opens and closes', () => {
    expect(send('ITEM.EXPAND', 'app')).toEqual({ expandedKeys: ['src', 'app'] });
    expect(send('ITEM.EXPAND', 'src')).toEqual({});
    expect(send('ITEM.EXPAND', 'readme')).toEqual({});
    expect(send('ITEM.COLLAPSE', 'src')).toEqual({ expandedKeys: [] });
    expect(send('ITEM.COLLAPSE', 'app')).toEqual({});
  });

  it('* opens every enabled expandable sibling, the node included, in one change', () => {
    const wide = { itemFacts: { docs: { expandable: true }, readme: { expandable: true, disabled: true } } };
    expect(send('ITEM.EXPAND_SIBLINGS', 'src', { expandedKeys: [], ...wide, nodes: nodesOf([]) })).toEqual({
      expandedKeys: ['src', 'docs'],
    });
    expect(send('ITEM.EXPAND_SIBLINGS', 'src', { expandedKeys: ['src'], ...wide })).toEqual({
      expandedKeys: ['src', 'docs'],
    });
    expect(send('ITEM.EXPAND_SIBLINGS', 'readme')).toEqual({});
  });

  it('Enter asks the adapter to click, but not on a disabled node', () => {
    expect(send('ITEM.ACTIVATE', 'index')).toEqual({ click: 'index' });
    expect(send('ITEM.ACTIVATE', 'index', { itemFacts: { index: { disabled: true } } })).toEqual({});
  });

  it('moves focus and sets the active node', () => {
    expect(transitionTree(state, { type: 'FOCUS.MOVE', key: 'app', event })).toEqual({ focus: 'app' });
    expect(transitionTree(state, { type: 'ITEM.FOCUS', key: 'app' })).toEqual({ active: 'app' });
  });
});

describe('tab stop', () => {
  const stop = (over: Partial<TreeState<Item>>) => resolveTreeTabStop(stateOf({ expandedKeys: ['src'], ...over }));

  it('is the first enabled node by default', () => {
    expect(stop({})).toBe('src');
    expect(stop({ itemFacts: { src: { disabled: true } } })).toBe('app');
  });

  it('is the active node while it is in the list and enabled', () => {
    expect(stop({ activeKey: 'index', value: ['readme'] })).toBe('index');
    expect(stop({ activeKey: 'index', itemFacts: { index: { disabled: true } }, value: ['readme'] })).toBe('readme');
    expect(stop({ activeKey: 'gone', value: ['readme'] })).toBe('readme');
  });

  it('is the first selected enabled node', () => {
    expect(stop({ value: ['readme', 'index'] })).toBe('index');
    expect(stop({ value: ['index', 'readme'], itemFacts: { index: { disabled: true } } })).toBe('readme');
  });

  it('ignores a selected node inside a closed parent', () => {
    expect(stop({ expandedKeys: [], value: ['main'] })).toBe('src');
  });

  it('is none when every node is disabled', () => {
    const itemFacts = Object.fromEntries(
      ['src', 'app', 'index', 'docs', 'readme'].map((key) => [key, { disabled: true }]),
    );
    expect(stop({ itemFacts })).toBeUndefined();
  });

  it('gives exactly one item tabindex 0', () => {
    const state = stateOf({ expandedKeys: ['src'], value: ['index'] });
    const tabs = state.nodes.map((node) => getTreeItemProps(state, node, undefined, vi.fn()).tabIndex);
    expect(tabs.filter((tab) => tab === 0)).toHaveLength(1);
    expect(tabs[state.nodes.findIndex((node) => node.key === 'index')]).toBe(0);
  });
});

describe('focus target', () => {
  const full = (): TreeNode<Item>[] => nodesOf(['src', 'app']);
  const target = (focused: string | null, after: Partial<TreeState<Item>>, before = full()) =>
    resolveTreeFocusTarget(stateOf(after), before, focused);
  const item = (key: string) => ({ kind: 'item', key });
  const down = (disabled: string[]) => Object.fromEntries(disabled.map((key) => [key, { disabled: true }]));

  it.each([
    ['N under P, P closed', 'util', { expandedKeys: ['src'] }, item('app')],
    ['N under P under G, G closed', 'util', { expandedKeys: [] }, item('src')],
    ['N under a disabled P, P closed', 'util', { expandedKeys: ['src'], itemFacts: down(['app']) }, item('src')],
    [
      'N under a disabled P, the grandparent too',
      'util',
      { expandedKeys: ['src'], itemFacts: down(['app', 'src']) },
      item('index'),
    ],
    [
      'N removed from items',
      'util',
      { nodes: nodesOf(['src', 'app']).filter((node) => node.key !== 'util') },
      item('app'),
    ],
    [
      'a root-level N removed',
      'readme',
      { nodes: nodesOf(['src', 'app']).filter((node) => node.key !== 'readme') },
      item('src'),
    ],
    ['N becomes disabled', 'util', { expandedKeys: ['src', 'app'], itemFacts: down(['util']) }, item('util')],
    ['other nodes collapse', 'readme', { expandedKeys: [] }, item('readme')],
    ['the last node, items empty', 'readme', { nodes: [] }, { kind: 'root' }],
  ])('%s', (_name, focused, after, expected) => {
    expect(target(focused, after)).toEqual(expected);
  });

  it('moves no focus when it was outside the tree', () => {
    expect(target(null, { expandedKeys: [] })).toEqual({ kind: 'none' });
    expect(resolveTreeFocusTarget(stateOf(), full(), undefined)).toEqual({ kind: 'none' });
  });
});
