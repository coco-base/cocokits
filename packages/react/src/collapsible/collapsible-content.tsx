'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { collapsibleAnatomy, getCollapsibleProps } from '@cocokits/machines/collapsible';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useCollapsibleContext } from './collapsible-context';
import type {
  CollapsibleContentProps,
  CollapsiblePart,
  CollapsibleRenderProps,
  CollapsibleState,
} from './collapsible.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the collapsible; a consumer value can never replace them. */
const RESERVED = ['id', 'hidden', 'data-state', 'data-disabled'];

function CollapsibleContentImpl({
  forceMount = false,
  render,
  ref,
  children,
  ...rest
}: CollapsibleContentProps): ReactElement {
  const context = useCollapsibleContext('Collapsible.Content');
  const themeAttrs = useThemeAttrs(collapsibleAnatomy).content;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, context.contentRef);

  // The element is always rendered, so the trigger can point `aria-controls` at it. Closed, it is `hidden` and holds
  // no children, unless `forceMount` keeps them.
  const ours = {
    ...themeAttrs,
    ...toReactProps(getCollapsibleProps(context.state, context.dispatch).content),
    ref: mergedRef,
  };
  const props = mergeProps(ours, {
    ...withoutReserved(rest, RESERVED),
    children: context.present || forceMount ? children : undefined,
  }) as unknown as CollapsibleRenderProps;
  return renderElement<CollapsibleRenderProps, CollapsibleState>(render, 'div', props, {
    open: context.open,
    disabled: context.disabled,
  });
}

/**
 * The block that the trigger shows and hides. It renders a `<div>` with a generated `id` that the trigger points
 * `aria-controls` at. Native `div` props pass through, and `ref` reaches the element.
 *
 * Closed content keeps its element, with the native `hidden` attribute, and holds no children. With `forceMount`,
 * it keeps its children while it is closed.
 *
 * After mount, it sets `--collapsible-content-height` and `--collapsible-content-width` for the open and close
 * animation. It stays shown until the close animation has finished.
 *
 * @example
 * <Collapsible.Content>Orders leave in two days.</Collapsible.Content>
 * @cckPart content
 * @param props - The Content props.
 * @returns The rendered element.
 */
export const CollapsibleContent: CollapsiblePart<CollapsibleContentProps> = Object.assign(CollapsibleContentImpl, {
  displayName: 'Collapsible.Content',
});
