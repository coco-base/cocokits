import { dataAttr } from '@cocokits/utils';
import { cascadeValue, treeCascades } from './tree-cascade';
import { createTreeItemKeyDown } from './tree-keyboard';
import {
  getTreeNodeConfig,
  resolveTreeEntries,
  resolveTreeEntry,
  resolveTreeTabStop,
  treeItemId,
} from './tree-entries';
import { treeAnatomy } from './tree.anatomy';
import type {
  TreeEntry,
  TreeEvent,
  TreeItemCheckboxProps,
  TreeItemIndicatorProps,
  TreeItemOwn,
  TreeItemProps,
  TreeNode,
  TreeRootProps,
  TreeState,
  TreeTransition,
} from './tree.types';

/** The clicks that reached an indicator or a checkbox first; the item's own handler skips them. */
const partClicks = new WeakSet<Event>();

/** The tab stop of each state, so the props of all its items resolve it once. */
const tabStops = new WeakMap<TreeState, TreeNode | null>();

/**
 * Whether the item of `node` is the tab stop of the state. The kept answer is checked against the config of its node
 * (and a tree without one against the asking node), so a `nodeConfig` that reads changing data moves the tab stop.
 */
function isTabStop(state: TreeState, entry: TreeEntry): boolean {
  let stop = tabStops.get(state);
  const own = entry.node;
  const stale =
    stop === undefined ||
    (stop === null
      ? !entry.disabled
      : resolveTreeEntry(state, stop, undefined, stop === own ? getTreeNodeConfig(state, own) : undefined).disabled);
  if (stale) {
    const key = resolveTreeTabStop(state);
    stop = state.nodes.find((node) => node.key === key) ?? null;
    tabStops.set(state, stop);
  }
  return stop?.key === own.key;
}

const toggled = (keys: readonly string[], key: string): readonly string[] =>
  keys.includes(key) ? keys.filter((own) => own !== key) : [...keys, key];

function selected(state: TreeState, key: string): readonly string[] | undefined {
  const value = state.value ?? [];
  const mode = state.selectionMode ?? 'none';
  if (mode === 'none') return undefined;
  if (mode === 'multiple') return cascadeValue(state, key, toggled(value, key));
  return value.length === 1 && value[0] === key ? undefined : [key];
}

function expandedAfter(state: TreeState, entry: TreeEntry): readonly string[] | undefined {
  return entry.expandable ? toggled(state.expandedKeys ?? [], entry.node.key) : undefined;
}

function expandSiblings(state: TreeState, entries: readonly TreeEntry[], entry: TreeEntry): TreeTransition {
  const open = state.expandedKeys ?? [];
  const keys = entries
    .filter(
      (own) =>
        own.node.parentKey === entry.node.parentKey && !own.disabled && own.expandable && !open.includes(own.node.key),
    )
    .map((own) => own.node.key);
  return keys.length === 0 ? {} : { expandedKeys: [...open, ...keys] };
}

type NodeEvent = Exclude<TreeEvent, { type: 'FOCUS.MOVE' | 'ITEM.FOCUS' }>;
type Handler = (state: TreeState, entry: TreeEntry, event: NodeEvent) => TreeTransition;

const open = (state: TreeState): readonly string[] => state.expandedKeys ?? [];

/** One handler per event of an enabled node. */
const handlers: Readonly<Record<NodeEvent['type'], Handler>> = {
  'ITEM.ACTIVATE': (_state, entry) => ({ click: entry.node.key }),
  'ITEM.SELECT': (state, entry) => {
    const value = selected(state, entry.node.key);
    return value ? { value } : {};
  },
  'ITEM.EXPAND': (state, entry) =>
    entry.expandable && !entry.expanded ? { expandedKeys: [...open(state), entry.node.key] } : {},
  'ITEM.COLLAPSE': (state, entry) =>
    entry.expanded ? { expandedKeys: open(state).filter((own) => own !== entry.node.key) } : {},
  'ITEM.EXPAND_SIBLINGS': (state, entry) => expandSiblings(state, resolveTreeEntries(state), entry),
  'ITEM.CLICK': (state, entry, event) => {
    const target = event.type === 'ITEM.CLICK' ? event.target : 'item';
    const value = target === 'indicator' ? undefined : selected(state, entry.node.key);
    const expandedKeys = target === 'checkbox' ? undefined : expandedAfter(state, entry);
    return { ...(value ? { value } : {}), ...(expandedKeys ? { expandedKeys } : {}) };
  },
};

/**
 * Computes what the adapter does after an event. Pure: no input is changed. A disabled node ignores every event
 * but `FOCUS.MOVE` and `ITEM.FOCUS`.
 *
 * - A click on an item selects by the mode, then toggles its key in the expanded keys while it is expandable.
 * - A click on an indicator only toggles, and only while the node is expandable.
 * - A click on a checkbox only selects, with the cascade of `propagateSelect` and `bubbleSelect` in `multiple`.
 * - Space selects like a click but never toggles; ArrowRight and ArrowLeft open and close; `*` opens the enabled
 *   expandable siblings. Enter asks the adapter to click the element.
 *
 * @param state - The tree state.
 * @param event - The event an adapter sent.
 * @returns The new value and expanded keys, the key to focus and the key to click; each only when it changes.
 */
export function transitionTree<T>(state: TreeState<T>, event: TreeEvent): TreeTransition {
  if (event.type === 'FOCUS.MOVE') return { focus: event.key };
  if (event.type === 'ITEM.FOCUS') return { active: event.key };
  const plain = state as TreeState;
  const entry = resolveTreeEntries(plain).find((own) => own.node.key === event.key);
  return !entry || entry.disabled ? {} : handlers[event.type](plain, entry, event);
}

/**
 * Computes the props of the root. Pure: no DOM, same result on the server and the client.
 *
 * @param state - The tree state.
 * @returns The root props.
 */
export function getTreeProps(state: { readonly selectionMode?: TreeState['selectionMode'] }): TreeRootProps {
  return {
    class: treeAnatomy.classes.root,
    role: 'tree',
    tabIndex: -1,
    'aria-multiselectable': state.selectionMode === 'multiple' ? 'true' : undefined,
  };
}

/**
 * Computes the props of one item. Pure. The handlers send events; they compute nothing while the props are computed.
 *
 * @param state - The tree state.
 * @param node - The node the item draws.
 * @param own - What the item says of itself (`disabled`, `expandable`); it wins over the registered facts.
 * @param send - Receives the events of the handlers; pass them to {@link transitionTree}.
 * @returns The item props.
 */
export function getTreeItemProps<T>(
  state: TreeState<T>,
  node: TreeNode<T>,
  own: TreeItemOwn | undefined,
  send: (event: TreeEvent) => void,
): TreeItemProps {
  const config = getTreeNodeConfig(state, node);
  const entry = resolveTreeEntry(state, node, own, config);
  const mode = state.selectionMode ?? 'none';
  const cascades = treeCascades(state);
  return {
    class: treeAnatomy.classes.item,
    id: treeItemId(state.id, node.key),
    role: 'treeitem',
    tabIndex: isTabStop(state as TreeState, entry) ? 0 : -1,
    'aria-level': node.level,
    'aria-setsize': node.setSize,
    'aria-posinset': node.posInSet,
    'aria-expanded': entry.expandable ? (entry.expanded ? 'true' : 'false') : undefined,
    'aria-selected': mode !== 'none' && !entry.disabled && !cascades ? (entry.selected ? 'true' : 'false') : undefined,
    'aria-checked': cascades ? (entry.indeterminate ? 'mixed' : entry.selected ? 'true' : 'false') : undefined,
    'aria-disabled': entry.disabled ? 'true' : undefined,
    'aria-description': config.description,
    'data-expandable': dataAttr(entry.expandable),
    'data-expanded': dataAttr(entry.expanded),
    'data-selected': dataAttr(entry.selected),
    'data-disabled': dataAttr(entry.disabled),
    'data-indeterminate': dataAttr(entry.indeterminate),
    style: { '--tree-level': String(node.level) },
    onClick: (event) => {
      if (event.defaultPrevented || partClicks.has(event)) return;
      send({ type: 'ITEM.CLICK', key: node.key, target: 'item' });
    },
    onFocus: () => {
      send({ type: 'ITEM.FOCUS', key: node.key });
    },
    onKeyDown: createTreeItemKeyDown(withFacts(state, node, own), node.key, send),
  };
}

/** The state with the item's own facts, so the key handler sees what the item rendered. */
function withFacts<T>(state: TreeState<T>, node: TreeNode<T>, own: TreeItemOwn | undefined): TreeState<T> {
  if (!own) return state;
  return { ...state, itemFacts: { ...state.itemFacts, [node.key]: { ...state.itemFacts?.[node.key], ...own } } };
}

/**
 * Computes the props of the indicator inside one item. Pure. Its click sends `ITEM.CLICK` for the indicator and
 * the item's own click handler skips it, so the click does not select.
 *
 * @param state - The tree state.
 * @param node - The node of the item the indicator is in.
 * @param own - What the item says of itself, as for {@link getTreeItemProps}.
 * @param send - Receives the event of the click.
 * @returns The indicator props.
 */
export function getTreeItemIndicatorProps<T>(
  state: TreeState<T>,
  node: TreeNode<T>,
  own: TreeItemOwn | undefined,
  send: (event: TreeEvent) => void,
): TreeItemIndicatorProps {
  const entry = resolveTreeEntry(state, node, own);
  return {
    class: treeAnatomy.classes.itemIndicator,
    'aria-hidden': 'true',
    hidden: entry.expandable ? undefined : true,
    'data-expanded': dataAttr(entry.expanded),
    onClick: (event) => {
      partClicks.add(event);
      if (!event.defaultPrevented) send({ type: 'ITEM.CLICK', key: node.key, target: 'indicator' });
    },
  };
}

/**
 * Computes the props of the checkbox inside one item. Pure. Its click sends `ITEM.CLICK` for the checkbox and the
 * item's own click handler skips it, so the click selects with the cascade and never opens or closes the node.
 *
 * @param state - The tree state.
 * @param node - The node of the item the checkbox is in.
 * @param own - What the item says of itself, as for {@link getTreeItemProps}.
 * @param send - Receives the event of the click.
 * @returns The checkbox props.
 */
export function getTreeItemCheckboxProps<T>(
  state: TreeState<T>,
  node: TreeNode<T>,
  own: TreeItemOwn | undefined,
  send: (event: TreeEvent) => void,
): TreeItemCheckboxProps {
  const entry = resolveTreeEntry(state, node, own);
  return {
    class: treeAnatomy.classes.itemCheckbox,
    'aria-hidden': 'true',
    hidden: state.selectionMode === 'multiple' ? undefined : true,
    'data-selected': dataAttr(entry.selected),
    'data-indeterminate': dataAttr(entry.indeterminate),
    onClick: (event) => {
      partClicks.add(event);
      if (!event.defaultPrevented) send({ type: 'ITEM.CLICK', key: node.key, target: 'checkbox' });
    },
  };
}
