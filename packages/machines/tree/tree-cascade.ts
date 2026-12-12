import type { TreeState } from './tree.types';

/** The keys of the whole data: the children and the parent of each key, and every key in data order. */
interface TreeIndex {
  readonly children: ReadonlyMap<string, readonly string[]>;
  readonly parent: ReadonlyMap<string, string | null>;
  readonly order: readonly string[];
}

interface Reader<T> {
  readonly getKey: (item: T) => string;
  readonly getChildren: (item: T) => readonly T[] | null | undefined;
}

/**
 * Whether the tree cascades: `multiple` with `propagateSelect` or `bubbleSelect`.
 *
 * @param state - The part of the tree state that decides it.
 * @returns `true` while a selection reaches other nodes and the nodes report `aria-checked`.
 */
export function treeCascades(state: Pick<TreeState, 'selectionMode' | 'propagateSelect' | 'bubbleSelect'>): boolean {
  return state.selectionMode === 'multiple' && (state.propagateSelect === true || state.bubbleSelect === true);
}

/** Reads the whole data, open or closed; the later node of a duplicate key is left out with its subtree. */
function buildTreeIndex<T>(items: readonly T[], reader: Reader<T>): TreeIndex {
  const children = new Map<string, string[]>();
  const parent = new Map<string, string | null>();
  const order: string[] = [];
  const visit = (siblings: readonly T[], parentKey: string | null): string[] => {
    const keys: string[] = [];
    for (const item of siblings) {
      const key = reader.getKey(item);
      if (parent.has(key)) continue;
      parent.set(key, parentKey);
      order.push(key);
      keys.push(key);
      children.set(key, visit(reader.getChildren(item) ?? [], key));
    }
    return keys;
  };
  visit(items, null);
  return { children, parent, order };
}

function descendantsOf(index: TreeIndex, key: string): string[] {
  const found: string[] = [];
  const walk = (own: string): void => {
    for (const child of index.children.get(own) ?? []) {
      found.push(child);
      walk(child);
    }
  };
  walk(key);
  return found;
}

/**
 * The keys of the nodes with some, but not all, of their descendants in the value. Reads the whole data.
 *
 * @param items - The root items.
 * @param reader - How to read a key and the children.
 * @param value - The selected keys.
 * @returns The keys of the indeterminate nodes.
 */
export function indeterminateKeys<T>(
  items: readonly T[],
  reader: Reader<T>,
  value: readonly string[],
): ReadonlySet<string> {
  const index = buildTreeIndex(items, reader);
  const selected = new Set(value);
  const total = new Map<string, number>();
  const chosen = new Map<string, number>();
  const result = new Set<string>();
  for (const key of [...index.order].reverse()) {
    const all = total.get(key) ?? 0;
    const some = chosen.get(key) ?? 0;
    if (some > 0 && some < all) result.add(key);
    const parent = index.parent.get(key);
    if (parent == null) continue;
    total.set(parent, (total.get(parent) ?? 0) + all + 1);
    chosen.set(parent, (chosen.get(parent) ?? 0) + some + (selected.has(key) ? 1 : 0));
  }
  return result;
}

/**
 * The value after the key was added to or removed from it: `propagateSelect` appends or removes the descendants,
 * then `bubbleSelect` walks the ancestors, nearest first, and appends each one whose children are all in the value
 * or removes it. Reads the whole data. Pure.
 *
 * @param state - The tree state; without `items`, `getKey` and `getChildren` the value is returned as it is.
 * @param key - The key that was toggled.
 * @param value - The value with the key already added or removed.
 * @returns The final value.
 */
export function cascadeValue(state: TreeState, key: string, value: readonly string[]): readonly string[] {
  if (!treeCascades(state) || !state.items || !state.getKey || !state.getChildren) return value;
  const index = buildTreeIndex(state.items, { getKey: state.getKey, getChildren: state.getChildren });
  if (!index.parent.has(key)) return value;
  let next = [...value];
  if (state.propagateSelect) {
    const below = descendantsOf(index, key);
    next = next.includes(key)
      ? [...next, ...below.filter((own) => !next.includes(own))]
      : next.filter((own) => !below.includes(own));
  }
  if (state.bubbleSelect) {
    for (let up = index.parent.get(key); up != null; up = index.parent.get(up)) {
      const full = (index.children.get(up) ?? []).every((own) => next.includes(own));
      const has = next.includes(up);
      if (full && !has) next = [...next, up];
      else if (!full && has) next = next.filter((own) => own !== up);
    }
  }
  return next;
}
