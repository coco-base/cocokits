'use client';

import type { ReactElement } from 'react';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { BreadcrumbPart, BreadcrumbSeparatorProps } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbSeparatorImpl({ render, ref, children, ...rest }: BreadcrumbSeparatorProps): ReactElement {
  // Content you give wins; else the icon the theme names in `components.breadcrumb.icons.separator`, else `chevron-right`.
  const iconName = usePartIcon(breadcrumbAnatomy, 'separator', children);
  return useBreadcrumbPart('separator', 'li', getBreadcrumbProps().separator, {
    render,
    ref,
    children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    rest,
    reserved: ['aria-hidden'],
  });
}

/**
 * The mark between two items. It renders an `<li aria-hidden="true">`, because only `li` is valid inside the list.
 * Put your own content inside it, or leave it empty to draw an icon.
 *
 * @remarks The icon is the one that the theme names for the part, else `chevron-right`. Native `li` props pass
 * through, and `ref` reaches the element. Assistive technology skips the separator.
 *
 * @example
 * <Breadcrumb.Separator />
 * <Breadcrumb.Separator>/</Breadcrumb.Separator>
 * @cckPart separator
 * @param props - The Separator props.
 * @returns The rendered element.
 */
export const BreadcrumbSeparator: BreadcrumbPart<BreadcrumbSeparatorProps> = Object.assign(BreadcrumbSeparatorImpl, {
  displayName: 'Breadcrumb.Separator',
});
