'use client';

import type { MouseEvent, ReactElement } from 'react';
import { getTreeItemIndicatorProps, treeAnatomy } from '@cocokits/machines/tree';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useTreeContext, useTreeItemContext } from './tree-context';
import type { TreeItemIndicatorProps, TreePart } from './tree.types';

/** The attributes that state the indicator; a consumer value can never replace them. */
const RESERVED = ['aria-hidden', 'hidden', 'data-expanded'];

function TreeItemIndicatorImpl({ children, ref, ...rest }: TreeItemIndicatorProps): ReactElement {
  const tree = useTreeContext('Tree.ItemIndicator');
  const item = useTreeItemContext('Tree.ItemIndicator');
  const mergedRef = useMergedRef<HTMLElement>(ref, undefined, undefined);
  const themeAttrs = useThemeAttrs(treeAnatomy).itemIndicator;
  const { onClick, ...attributes } = getTreeItemIndicatorProps(tree.state, item.node, item.own, item.send);
  const iconName = usePartIcon(treeAnatomy, 'itemIndicator', children);
  const ours = {
    ...themeAttrs,
    ...toReactProps(attributes),
    onClick: (event: MouseEvent<HTMLElement>) => {
      tree.start(event.nativeEvent);
      onClick(event.nativeEvent);
    },
    ref: mergedRef,
  };
  const props = mergeProps(ours, withoutReserved(rest, RESERVED));
  return <span {...props}>{iconName === undefined ? children : <SvgIcon iconName={iconName} />}</span>;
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
