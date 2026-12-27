'use client';

import { isValidElement, type MouseEvent, type ReactElement, type Ref } from 'react';
import { getTreeItemIndicatorProps, resolveTreeEntry, treeAnatomy } from '@cocokits/machines/tree';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useTreeContext, useTreeItemContext } from './tree-context';
import { treeItemState } from './tree-item-state';
import type { TreeItemIndicatorProps, TreeItemState, TreePart, TreeRenderProps } from './tree.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the indicator; a consumer value can never replace them. */
const RESERVED = ['aria-hidden', 'hidden', 'data-expanded'];

function TreeItemIndicatorImpl({ render, children, ref, ...rest }: TreeItemIndicatorProps): ReactElement {
  const tree = useTreeContext('Tree.ItemIndicator');
  const item = useTreeItemContext('Tree.ItemIndicator');
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const themeAttrs = useThemeAttrs(treeAnatomy).itemIndicator;
  const { onClick, ...attributes } = getTreeItemIndicatorProps(tree.state, item.node, item.own, item.send);
  const iconName = usePartIcon(treeAnatomy, 'itemIndicator', children);
  const ours = {
    ...themeAttrs,
    ...toReactProps(attributes),
    children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    onClick: (event: MouseEvent<HTMLElement>) => {
      tree.start(event.nativeEvent);
      onClick(event.nativeEvent);
    },
    ref: mergedRef,
  };
  const props = mergeProps(ours, withoutReserved(rest, RESERVED)) as unknown as TreeRenderProps;
  const state = treeItemState(resolveTreeEntry(tree.state, item.node, item.own));
  return renderElement<TreeRenderProps, TreeItemState>(render, 'span', props, state);
}

/**
 * The sign of an open or closed node. It renders a `<span aria-hidden="true">` inside the `Tree.Item` and is
 * `hidden` while the node cannot open. A click on it opens or closes the node and does not select it.
 *
 * It shows its children; when not set, the icon of the theme, else a chevron.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Tree.ItemIndicator />
 * @cckPart itemIndicator
 * @param props - The ItemIndicator props.
 * @returns The rendered element.
 */
export const TreeItemIndicator: TreePart<TreeItemIndicatorProps> = Object.assign(TreeItemIndicatorImpl, {
  displayName: 'Tree.ItemIndicator',
});
