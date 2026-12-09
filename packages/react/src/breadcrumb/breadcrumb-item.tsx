'use client';

import type { ReactElement } from 'react';
import { getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import type { BreadcrumbItemProps, BreadcrumbPart } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbItemImpl({ render, ref, children, ...rest }: BreadcrumbItemProps): ReactElement {
  return useBreadcrumbPart('item', 'li', getBreadcrumbProps().item, { render, ref, children, rest });
}

/**
 * One step of the trail. It renders an `<li>` that holds one link, the current page, or the ellipsis with your own
 * control around it. Native `li` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Breadcrumb.Item>
 *   <Breadcrumb.Link href="/orders">Orders</Breadcrumb.Link>
 * </Breadcrumb.Item>
 * @cckPart item
 * @param props - The Item props.
 * @returns The rendered element.
 */
export const BreadcrumbItem: BreadcrumbPart<BreadcrumbItemProps> = Object.assign(BreadcrumbItemImpl, {
  displayName: 'Breadcrumb.Item',
});
