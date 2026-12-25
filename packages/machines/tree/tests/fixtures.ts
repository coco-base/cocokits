import { vi, type Mock } from 'vitest';
import type { Typeahead } from '@cocokits/cdk/roving-focus';
import {
  createTreeItemKeyDown,
  flattenTree,
  resolveTreeTabStop,
  type TreeEvent,
  type TreeNode,
  type TreeState,
} from '../index';

export interface Item {
  id: string;
  text?: string;
  children?: Item[] | null;
}

/** src > (app > (main, util), index), docs (no children), readme. */
export const items: Item[] = [
  {
    id: 'src',
    children: [{ id: 'app', children: [{ id: 'main' }, { id: 'util' }] }, { id: 'index' }],
  },
  { id: 'docs', children: [] },
  { id: 'readme' },
];

export const getKey = (item: Item): string => item.id;
export const getChildren = (item: Item): Item[] | null | undefined => item.children;

export function nodesOf(
  expandedKeys: readonly string[] = [],
  value: readonly string[] = [],
  cascade = false,
): TreeNode<Item>[] {
  return flattenTree(items, { getKey, getChildren, expandedKeys, value, cascade });
}

export function stateOf(over: Partial<TreeState<Item>> = {}): TreeState<Item> {
  const expandedKeys = over.expandedKeys ?? [];
  const value = over.value ?? [];
  const cascade = over.selectionMode === 'multiple' && (over.propagateSelect === true || over.bubbleSelect === true);
  const state: TreeState<Item> = {
    id: 't1',
    nodes: nodesOf(expandedKeys, value, cascade),
    expandedKeys,
    value,
    selectionMode: 'single',
    items,
    getKey,
    getChildren,
    ...over,
  };
  return { ...state, tabStop: resolveTreeTabStop(state) };
}

export const keys = (nodes: readonly TreeNode[]): string[] => nodes.map((node) => node.key);

export interface KeyInit {
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
}

/** A keydown for the node environment, which has no KeyboardEvent. */
export function key(keyName: string, init: KeyInit = {}): KeyboardEvent {
  const created = new Event('keydown', { cancelable: true });
  const { defaultPrevented, ...modifiers } = init;
  Object.assign(
    created,
    { key: keyName, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false },
    modifiers,
  );
  if (defaultPrevented) created.preventDefault();
  return created as KeyboardEvent;
}

export interface FakeTypeahead extends Typeahead {
  match: Mock<Typeahead['match']>;
}

export function fakeTypeahead(index: number | null, active = false): FakeTypeahead {
  return { match: vi.fn<Typeahead['match']>(() => index), isActive: () => active, reset: vi.fn() };
}

export interface Pressed {
  sent: TreeEvent | undefined;
  event: KeyboardEvent;
}

/** Presses a key on the item of `at` and returns the event it sent, if any. */
export function press(state: TreeState<Item>, at: string, keyName: string, init: KeyInit = {}): Pressed {
  const sent: TreeEvent[] = [];
  const event = key(keyName, init);
  createTreeItemKeyDown(state, at, (own) => sent.push(own))(event);
  return { sent: sent[0], event };
}

/** The node of a key; throws when the list has none. */
export function nodeOf(state: TreeState<Item>, nodeKey: string): TreeNode<Item> {
  const node = state.nodes.find((candidate) => candidate.key === nodeKey);
  if (!node) throw new Error(`no node ${nodeKey}`);
  return node;
}
