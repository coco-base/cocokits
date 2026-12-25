import { resolveNextIndex } from '@cocokits/cdk/roving-focus';
import { resolveTreeEntries } from './tree-entries';
import type { TreeEntry, TreeEvent, TreeKeyBinding, TreeKeyContext, TreeState } from './tree.types';

/** The handled keys, as data. The meta keyboard table has one row for each `row` and `context`. */
export const treeKeymap: readonly TreeKeyBinding[] = [
  { keys: ['Tab'], context: 'Page', intent: 'native', row: 'Tab / Shift+Tab' },
  { keys: ['ArrowDown', 'ArrowUp'], context: 'Node', intent: 'step', row: 'ArrowDown / ArrowUp' },
  { keys: ['Home', 'End'], context: 'Node', intent: 'edge', row: 'Home / End' },
  { keys: ['ArrowRight'], context: 'Closed expandable node', intent: 'expand', row: 'ArrowRight' },
  { keys: ['ArrowRight'], context: 'Open node', intent: 'enter-child', row: 'ArrowRight' },
  { keys: ['ArrowRight'], context: 'Node that cannot open', intent: 'none', row: 'ArrowRight' },
  { keys: ['ArrowLeft'], context: 'Open node', intent: 'collapse', row: 'ArrowLeft' },
  { keys: ['ArrowLeft'], context: 'Closed node with a parent', intent: 'parent', row: 'ArrowLeft' },
  { keys: ['ArrowLeft'], context: 'Closed node at the root level', intent: 'none', row: 'ArrowLeft' },
  { keys: ['Enter'], context: 'Node', intent: 'activate', row: 'Enter' },
  { keys: [' '], context: 'Node', intent: 'select', row: 'Space' },
  { keys: ['*'], context: 'Node', intent: 'expand-siblings', row: '*' },
  { keys: [], context: 'Node', intent: 'typeahead', row: 'Printable character' },
];

const shouldIgnore = (event: KeyboardEvent): boolean =>
  event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey;

/** Whether the key was pressed on an element other than the item: content inside it. */
function fromContent(event: KeyboardEvent, item: EventTarget | null): boolean {
  return event.target !== null && event.target !== item;
}

/** The context a key is pressed in, from the facts of the focused node. */
function contextOf(entry: TreeEntry, key: string): TreeKeyContext {
  if (key === 'ArrowRight') {
    if (!entry.expandable) return 'Node that cannot open';
    return entry.expanded ? 'Open node' : 'Closed expandable node';
  }
  if (key === 'ArrowLeft') {
    if (entry.expanded) return 'Open node';
    return entry.node.parentKey === null ? 'Closed node at the root level' : 'Closed node with a parent';
  }
  return 'Node';
}

function find(entry: TreeEntry, event: KeyboardEvent, typingSpace: boolean): TreeKeyBinding | undefined {
  const context = contextOf(entry, event.key);
  const isTypeahead = (binding: TreeKeyBinding): boolean => binding.intent === 'typeahead';
  if (typingSpace) return treeKeymap.find(isTypeahead);
  return (
    treeKeymap.find((binding) => binding.context === context && binding.keys.includes(event.key)) ??
    (event.key.length === 1 ? treeKeymap.find(isTypeahead) : undefined)
  );
}

function stepped(entries: readonly TreeEntry[], index: number, event: KeyboardEvent): string | undefined {
  const next = resolveNextIndex({
    key: event.key,
    count: entries.length,
    current: index,
    isDisabled: (at) => entries[at]?.disabled !== false,
    orientation: 'vertical',
    loop: false,
  });
  return next === null || next === index ? undefined : entries[next]?.node.key;
}

function firstEnabledChild(entries: readonly TreeEntry[], index: number): string | undefined {
  const parent = entries[index];
  for (const entry of entries.slice(index + 1)) {
    if (!parent || entry.node.level <= parent.node.level) return undefined;
    if (entry.node.parentKey === parent.node.key && !entry.disabled) return entry.node.key;
  }
  return undefined;
}

function typed<T>(
  state: TreeState<T>,
  entries: readonly TreeEntry<T>[],
  index: number,
  event: KeyboardEvent,
): string | undefined {
  const found = state.typeahead?.match(
    event.key,
    entries.map((entry) => ({
      disabled: entry.disabled,
      text: state.itemFacts?.[entry.node.key]?.textValue ?? state.readText?.(entry.node.key) ?? '',
    })),
    index,
  );
  return found === null || found === undefined ? undefined : entries[found]?.node.key;
}

type Sender = (event: TreeEvent) => void;
type KeyAction = (context: KeyContext) => void;

interface KeyContext {
  readonly state: TreeState;
  readonly entries: readonly TreeEntry[];
  readonly entry: TreeEntry;
  readonly index: number;
  readonly event: KeyboardEvent;
  readonly send: Sender;
}

const move = (context: KeyContext, key: string | undefined): void => {
  if (key !== undefined) context.send({ type: 'FOCUS.MOVE', key, event: context.event });
};

const sends =
  (type: 'ITEM.EXPAND' | 'ITEM.COLLAPSE' | 'ITEM.ACTIVATE' | 'ITEM.SELECT' | 'ITEM.EXPAND_SIBLINGS'): KeyAction =>
  (context) => {
    context.send({ type, key: context.entry.node.key, event: context.event });
  };

/** One action per intent; `native` and `none` rows send nothing. */
const actions: Partial<Record<TreeKeyBinding['intent'], KeyAction>> = {
  step: (context) => {
    move(context, stepped(context.entries, context.index, context.event));
  },
  edge: (context) => {
    move(context, stepped(context.entries, context.index, context.event));
  },
  'enter-child': (context) => {
    move(context, firstEnabledChild(context.entries, context.index));
  },
  parent: (context) => {
    const parent = context.entries.find((candidate) => candidate.node.key === context.entry.node.parentKey);
    move(context, parent && !parent.disabled ? parent.node.key : undefined);
  },
  typeahead: (context) => {
    move(context, typed(context.state, context.entries, context.index, context.event));
  },
  expand: sends('ITEM.EXPAND'),
  collapse: sends('ITEM.COLLAPSE'),
  activate: sends('ITEM.ACTIVATE'),
  select: sends('ITEM.SELECT'),
  'expand-siblings': sends('ITEM.EXPAND_SIBLINGS'),
};

/**
 * Builds the `keydown` handler of one item: the arrows, Home and End move the focus, ArrowRight and ArrowLeft open,
 * close and walk the levels, Enter clicks the item, Space selects it, `*` opens the siblings and a printable
 * character finds a node by its text. A key the tree does not handle is left alone, as is a vetoed, composing or
 * modified key, and any key pressed on an element inside the item. Space belongs to a typeahead search that is running.
 *
 * @param state - The tree state, with its facts and its typeahead.
 * @param key - The key of the item the handler is for.
 * @param send - Receives the event the key stands for.
 * @returns The handler. It takes the event and, optionally, the item element; without it the item is the event's
 * `currentTarget`. An adapter whose events are delegated, so `currentTarget` is not the item, passes the element.
 */
export function createTreeItemKeyDown<T>(
  state: TreeState<T>,
  key: string,
  send: (event: TreeEvent) => void,
): (event: KeyboardEvent, item?: EventTarget) => void {
  return (event, item) => {
    if (shouldIgnore(event) || (event.shiftKey && event.key.length > 1)) return;
    if (fromContent(event, item ?? event.currentTarget)) return;
    const entries = resolveTreeEntries(state);
    const index = entries.findIndex((entry) => entry.node.key === key);
    const entry = entries[index];
    if (!entry) return;
    const binding = find(entry, event, event.key === ' ' && state.typeahead?.isActive() === true);
    if (!binding || binding.intent === 'native') return;
    event.preventDefault();
    actions[binding.intent]?.({ state: state as TreeState, entries, entry, index, event, send });
  };
}
