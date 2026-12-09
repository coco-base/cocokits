'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { collapsibleAnatomy, getCollapsibleProps } from '@cocokits/machines/collapsible';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useCollapsibleContext } from './collapsible-context';
import type {
  CollapsibleIndicatorProps,
  CollapsiblePart,
  CollapsibleRenderProps,
  CollapsibleState,
} from './collapsible.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the collapsible; a consumer value can never replace them. */
const RESERVED = ['aria-hidden', 'data-state'];

function CollapsibleIndicatorImpl({ render, ref, children, ...rest }: CollapsibleIndicatorProps): ReactElement {
  const context = useCollapsibleContext('Collapsible.Indicator');
  const themeAttrs = useThemeAttrs(collapsibleAnatomy).indicator;
  const iconName = usePartIcon(collapsibleAnatomy, 'indicator', children);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = {
    ...themeAttrs,
    ...toReactProps(getCollapsibleProps(context.state, context.dispatch).indicator),
    children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    ref: mergedRef,
  };
  const props = mergeProps(ours, withoutReserved(rest, RESERVED)) as unknown as CollapsibleRenderProps;
  return renderElement<CollapsibleRenderProps, CollapsibleState>(render, 'span', props, {
    open: context.open,
    disabled: context.disabled,
  });
}

/**
 * The icon of the trigger that shows whether the content is open. It renders a `<span aria-hidden="true">` that
 * holds an icon drawn with `SvgIcon`: your content, else the icon the theme names in
 * `components.collapsible.icons`, else `chevron-down`. Put it inside the trigger; leave it out for no icon.
 *
 * Content you give it replaces the icon. A theme icon must be registered, for example with `IconProvider`.
 *
 * @example
 * <Collapsible.Indicator />
 * @cckPart indicator
 * @param props - The Indicator props.
 * @returns The rendered icon.
 */
export const CollapsibleIndicator: CollapsiblePart<CollapsibleIndicatorProps> = Object.assign(
  CollapsibleIndicatorImpl,
  { displayName: 'Collapsible.Indicator' },
);
