'use client';

import {
  isValidElement,
  useMemo,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type Ref,
} from 'react';
import { getTreeItemProps, getTreeNodeConfig, treeAnatomy, type TreeItemOwn } from '@cocokits/machines/tree';
import { toReactProps, useItemThemeAttrs, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { TreeItemContext, useTreeContext, type TreeItemContextValue } from './tree-context';
import type { TreeItemProps, TreeItemState, TreePart, TreeRenderProps } from './tree.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the node; a consumer value can never replace them. */
const RESERVED = [
  'id',
  'role',
  'tabIndex',
  'aria-level',
  'aria-setsize',
  'aria-posinset',
  'aria-expanded',
  'aria-selected',
  'aria-checked',
  'aria-disabled',
  'data-expandable',
  'data-expanded',
  'data-selected',
  'data-indeterminate',
  'data-disabled',
];

function TreeItemImpl({
  node,
  disabled,
  expandable,
  textValue,
  render,
  ref,
  children,
  ...rest
}: TreeItemProps): ReactElement {
  const context = useTreeContext('Tree.Item');
  const themeAttrs = useThemeAttrs(treeAnatomy).item;
  const itemThemeAttrs = useItemThemeAttrs(treeAnatomy);
  const own = useMemo<TreeItemOwn>(() => ({ disabled, expandable }), [disabled, expandable]);

  const { dispatch: send, start, setFacts, setElement, setFocused } = context;
  const props = getTreeItemProps(context.state, node, own, send);
  const { onClick, onFocus, onKeyDown, ...attributes } = props;
  const tone = getTreeNodeConfig(context.state, node).tone;
  const isDisabled = attributes['aria-disabled'] === 'true';

  const internalRef = useRef<HTMLElement | null>(null);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, internalRef);

  // The Root keeps the element of each node, for focus, clicks and typeahead.
  const { key } = node;
  useIsomorphicLayoutEffect(() => {
    setElement(key, internalRef.current);
    return () => {
      setElement(key, null);
    };
  }, [key, setElement]);
  // What the node says of itself reaches the Root, which computes the tab stop and the keys from it.
  useIsomorphicLayoutEffect(() => {
    setFacts(key, { disabled, expandable, textValue });
  }, [key, disabled, expandable, textValue, setFacts]);

  const ours = {
    ...themeAttrs,
    ...(tone === undefined ? {} : itemThemeAttrs('item', { color: tone })),
    ...toReactProps(attributes),
    onClick: (event: MouseEvent<HTMLElement>) => {
      start(event.nativeEvent);
      onClick(event.nativeEvent);
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      setFocused(key);
      start(event.nativeEvent);
      onFocus(event.nativeEvent);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      // A removed node loses focus without a blur the tree should believe: its key stays for the focus rule.
      if (event.currentTarget.isConnected) setFocused(null);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      start(event.nativeEvent);
      onKeyDown(event.nativeEvent, event.currentTarget);
    },
    // A disabled node takes no focus from a press.
    ...(isDisabled
      ? {
          onMouseDown: (event: MouseEvent<HTMLElement>) => {
            event.preventDefault();
          },
        }
      : {}),
    ref: mergedRef,
  };
  const merged = mergeProps(ours, {
    ...withoutReserved(rest, RESERVED),
    children,
  }) as unknown as TreeRenderProps;

  const itemContext = useMemo<TreeItemContextValue>(() => ({ node, own, send }), [node, own, send]);
  const entryState: TreeItemState = {
    expandable: attributes['data-expandable'] !== undefined,
    expanded: attributes['data-expanded'] !== undefined,
    selected: attributes['data-selected'] !== undefined,
    disabled: isDisabled,
  };
  return (
    <TreeItemContext.Provider value={itemContext}>
      {renderElement<TreeRenderProps, TreeItemState>(render, 'div', merged, entryState)}
    </TreeItemContext.Provider>
  );
}

/**
 * One visible node. It renders a `<div role="treeitem">` with `aria-level`, `aria-expanded`, `aria-selected` (or
 * `aria-checked` while the tree cascades) and the `data-*` attributes of the node. Write one for each node the Root
 * gives, as a direct child of the Root.
 *
 * A click selects the node by the `selectionMode`, then opens or closes it when it can open. Only one node is in the
 * tab order; the arrow keys move between the others.
 *
 * Native `div` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Tree.Item node={node} disabled={node.item.locked}>
 *   <Tree.ItemIndicator />
 *   {node.item.name}
 * </Tree.Item>
 * @cckPart item
 * @param props - The Item props.
 * @returns The rendered element.
 */
export const TreeItem: TreePart<TreeItemProps> = Object.assign(TreeItemImpl, {
  displayName: 'Tree.Item',
});
