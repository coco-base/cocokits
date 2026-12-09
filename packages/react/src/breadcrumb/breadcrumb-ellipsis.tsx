'use client';

import type { ReactElement } from 'react';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { BreadcrumbEllipsisProps, BreadcrumbPart } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbEllipsisImpl({ render, ref, children, ...rest }: BreadcrumbEllipsisProps): ReactElement {
  // Content you give wins; else the icon the theme names in `components.breadcrumb.icons.ellipsis`, else `more`.
  const iconName = usePartIcon(breadcrumbAnatomy, 'ellipsis', children);
  return useBreadcrumbPart('ellipsis', 'span', getBreadcrumbProps().ellipsis, {
    render,
    ref,
    children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    rest,
    reserved: ['aria-hidden'],
  });
}

/**
 * The mark for pages you left out. It renders a `<span aria-hidden="true">`. Put your own content inside it, or
 * leave it empty to draw an icon.
 *
 * @remarks The icon is the one that the theme names for the part, else `more`. The ellipsis is decorative: put it
 * inside your own control, such as a menu button, and name that control. Native `span` props pass through, and `ref`
 * reaches the element.
 *
 * @example
 * <Breadcrumb.Item>
 *   <Breadcrumb.Ellipsis />
 * </Breadcrumb.Item>
 * @cckPart ellipsis
 * @param props - The Ellipsis props.
 * @returns The rendered element.
 */
export const BreadcrumbEllipsis: BreadcrumbPart<BreadcrumbEllipsisProps> = Object.assign(BreadcrumbEllipsisImpl, {
  displayName: 'Breadcrumb.Ellipsis',
});
