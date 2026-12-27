'use client';

import { isValidElement, type MouseEvent, type ReactElement, type Ref } from 'react';
import { getTreeItemCheckboxProps, resolveTreeEntry, treeAnatomy } from '@cocokits/machines/tree';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useTreeContext, useTreeItemContext } from './tree-context';
import { treeItemState } from './tree-item-state';
import type { TreeItemCheckboxProps, TreeItemState, TreePart, TreeRenderProps } from './tree.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the checkbox; a consumer value can never replace them. */
const RESERVED = ['aria-hidden', 'hidden', 'data-selected', 'data-indeterminate'];

function TreeItemCheckboxImpl({ render, children, ref, ...rest }: TreeItemCheckboxProps): ReactElement {
  const tree = useTreeContext('Tree.ItemCheckbox');
  const item = useTreeItemContext('Tree.ItemCheckbox');
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const themeAttrs = useThemeAttrs(treeAnatomy).itemCheckbox;
  const { onClick, ...attributes } = getTreeItemCheckboxProps(tree.state, item.node, item.own, item.send);
  const checked = attributes['data-selected'] !== undefined && attributes['data-indeterminate'] === undefined;
  const iconName = usePartIcon(treeAnatomy, 'itemCheckbox', children, checked);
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
 * The box inside a node that shows whether it is selected, or partly selected when a node below it is. It renders a
 * `<span aria-hidden="true">` inside the `Tree.Item`, and is `hidden` unless the root is in the `multiple` mode.
 * A click on it selects or unselects the node, with the cascade of the root, and never opens or closes it.
 *
 * @remarks It shows its children; when not set, the icon of the theme, else a check mark while the node is
 * selected and not indeterminate. The item carries the state. Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Tree.ItemCheckbox />
 * @cckPart itemCheckbox
 * @param props - The ItemCheckbox props.
 * @returns The rendered element.
 */
export const TreeItemCheckbox: TreePart<TreeItemCheckboxProps> = Object.assign(TreeItemCheckboxImpl, {
  displayName: 'Tree.ItemCheckbox',
});
