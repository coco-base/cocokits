'use client';

import { isValidElement, useCallback, useId, useMemo, useRef, useState, type ReactElement, type Ref } from 'react';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import { createTypeahead } from '@cocokits/cdk/roving-focus';
import {
  flattenTree,
  getTreeProps,
  resolveTreeFocusTarget,
  resolveTreeTabStop,
  transitionTree,
  treeAnatomy,
  treeCascades,
  type TreeEvent,
  type TreeItemFacts,
  type TreeNode,
  type TreeNodeConfig,
  type TreeState as MachineState,
} from '@cocokits/machines/tree';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useControllableState } from '../internal/use-controllable-state';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { useTreeConfig } from './tree-config';
import { TreeContext, type TreeContextValue } from './tree-context';
import type { TreeChangeDetails, TreeRenderProps, TreeRootPart, TreeRootProps, TreeState } from './tree.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** One start list for every tree, so an untouched `value` keeps its identity. */
const NO_KEYS: readonly string[] = [];

const NAME_FIX = 'Add an aria-label, or an aria-labelledby that points to an element with text.';

const sameFacts = (a: TreeItemFacts | undefined, b: TreeItemFacts): boolean =>
  a !== undefined && a.disabled === b.disabled && a.expandable === b.expandable && a.textValue === b.textValue;

/** What the mounted items say of themselves, by key. */
type Facts = Readonly<Record<string, TreeItemFacts | undefined>>;

interface Latest {
  readonly machineState: MachineState;
  readonly setValue: (value: readonly string[], details: TreeChangeDetails) => void;
  readonly setExpanded: (keys: readonly string[], details: TreeChangeDetails) => void;
}

function TreeRootImpl<T>({
  items,
  getKey,
  getChildren,
  children,
  selectionMode = 'none',
  propagateSelect = false,
  bubbleSelect = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  expandedKeys: expandedProp,
  defaultExpandedKeys,
  onExpandedKeysChange,
  nodeConfig: nodeConfigProp,
  render,
  ref,
  ...rest
}: TreeRootProps<T>): ReactElement {
  const id = useId();
  const themeAttrs = useThemeAttrs(treeAnatomy).root;
  const { nodeConfig } = useTreeConfig(
    nodeConfigProp === undefined ? {} : { nodeConfig: nodeConfigProp as unknown as (node: TreeNode) => TreeNodeConfig },
  );
  const [value, setValue] = useControllableState<readonly string[], TreeChangeDetails>({
    value: valueProp,
    defaultValue: defaultValue ?? NO_KEYS,
    onChange: onValueChange,
    name: '<Tree.Root value>',
  });
  const [expandedKeys, setExpanded] = useControllableState<readonly string[], TreeChangeDetails>({
    value: expandedProp,
    defaultValue: defaultExpandedKeys ?? NO_KEYS,
    onChange: onExpandedKeysChange,
    name: '<Tree.Root expandedKeys>',
  });
  const [facts, setFactsState] = useState<Facts>({});
  const [activeKey, setActiveKey] = useState<string | undefined>(undefined);
  const [elements] = useState(() => new Map<string, HTMLElement>());
  const focusedKey = useRef<string | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const typeahead = useMemo(() => createTypeahead(), []);

  const cascade = treeCascades({ selectionMode, propagateSelect, bubbleSelect });
  const nodes = useMemo(
    () => flattenTree(items, { getKey, getChildren, expandedKeys, value, cascade }),
    [items, getKey, getChildren, expandedKeys, value, cascade],
  );

  const readText = useCallback((key: string): string => elements.get(key)?.textContent ?? '', [elements]);
  const machineState = useMemo<MachineState>(() => {
    const state: MachineState = {
      id,
      nodes,
      selectionMode,
      value,
      propagateSelect,
      bubbleSelect,
      items,
      getKey: getKey as MachineState['getKey'],
      getChildren: getChildren as MachineState['getChildren'],
      expandedKeys,
      nodeConfig,
      itemFacts: facts,
      activeKey,
      readText,
      typeahead,
    };
    return { ...state, tabStop: resolveTreeTabStop(state) };
  }, [
    id,
    nodes,
    selectionMode,
    value,
    propagateSelect,
    bubbleSelect,
    items,
    getKey,
    getChildren,
    expandedKeys,
    nodeConfig,
    facts,
    activeKey,
    readText,
    typeahead,
  ]);

  // Read by `dispatch` and by the focus rule, which handlers and effects call.
  const latest = useRef<Latest>({ machineState, setValue, setExpanded });
  useIsomorphicLayoutEffect(() => {
    latest.current = { machineState, setValue, setExpanded };
  });

  const origin = useRef<Event | null>(null);
  const start = useCallback((event: Event | null): void => {
    origin.current = event;
  }, []);

  const dispatch = useCallback(
    (event: TreeEvent): void => {
      const state = latest.current;
      const result = transitionTree(state.machineState, event);
      const details = { reason: 'user', event: origin.current } as const;
      if (result.active !== undefined) setActiveKey(result.active);
      if (result.value) state.setValue(result.value, details);
      if (result.expandedKeys) state.setExpanded(result.expandedKeys, details);
      if (result.focus !== undefined) elements.get(result.focus)?.focus();
      if (result.click !== undefined) elements.get(result.click)?.click();
    },
    [elements],
  );

  const setFacts = useCallback((key: string, own: TreeItemFacts): void => {
    setFactsState((previous) => (sameFacts(previous[key], own) ? previous : { ...previous, [key]: own }));
  }, []);
  const setElement = useCallback(
    (key: string, element: HTMLElement | null): void => {
      if (element) {
        elements.set(key, element);
        return;
      }
      elements.delete(key);
      setFactsState((previous) => {
        if (!(key in previous)) return previous;
        return Object.fromEntries(Object.entries(previous).filter(([own]) => own !== key));
      });
    },
    [elements],
  );
  const setFocused = useCallback((key: string | null): void => {
    focusedKey.current = key;
  }, []);

  // When the node that has focus leaves the list, the focus goes to its nearest enabled ancestor, else to the tab stop.
  const previousNodes = useRef<readonly TreeNode[]>(nodes);
  useIsomorphicLayoutEffect(() => {
    const previous = previousNodes.current;
    previousNodes.current = nodes;
    const focused = focusedKey.current;
    if (focused === null || nodes.some((node) => node.key === focused)) return;
    const target = resolveTreeFocusTarget(latest.current.machineState, previous, focused);
    if (target.kind === 'item') moveFocusInFrame(elements.get(target.key));
    else if (target.kind === 'root') moveFocusInFrame(rootRef.current);
  }, [nodes, elements]);

  useUnnamedWarning('Tree', rootRef, { fix: NAME_FIX });

  const context = useMemo<TreeContextValue>(
    () => ({ state: machineState, dispatch, start, setFacts, setElement, setFocused }),
    [machineState, dispatch, start, setFacts, setElement, setFocused],
  );

  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, rootRef);
  const ours = { ...themeAttrs, ...toReactProps(getTreeProps({ selectionMode })), ref: mergedRef };
  const props = mergeProps(ours, {
    ...rest,
    children: typeof children === 'function' ? children(nodes) : undefined,
  }) as unknown as TreeRenderProps;
  return (
    <TreeContext.Provider value={context}>
      {renderElement<TreeRenderProps, TreeState>(render, 'div', props, { selectionMode })}
    </TreeContext.Provider>
  );
}

/**
 * Nested data that shows as a list of nodes that open and close, such as a file explorer. It renders a
 * `<div role="tree">`, works out the visible nodes from `items` and gives them to its children.
 *
 * Name the tree with `aria-label` or `aria-labelledby`. Control the selection with `value` and `onValueChange`, and
 * the open nodes with `expandedKeys` and `onExpandedKeysChange`; or set `defaultValue` and `defaultExpandedKeys`.
 *
 * The arrow keys, Home and End move between the enabled nodes, and typing a character finds a node by its text.
 *
 * Native `div` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Tree.Root aria-label="Files" items={files} getKey={(file) => file.id} getChildren={(file) => file.children}>
 *   {(nodes) => nodes.map((node) => (
 *     <Tree.Item key={node.key} node={node}>
 *       <Tree.ItemIndicator />
 *       <Tree.ItemCheckbox />
 *       {node.item.name}
 *     </Tree.Item>
 *   ))}
 * </Tree.Root>
 * @cckPart root
 * @typeParam T - The type of one item of `items`.
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const TreeRoot: TreeRootPart = Object.assign(TreeRootImpl, {
  displayName: 'Tree.Root',
});
