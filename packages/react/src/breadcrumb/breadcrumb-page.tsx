'use client';

import type { ReactElement } from 'react';
import { getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import type { BreadcrumbPageProps, BreadcrumbPart } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbPageImpl({ render, ref, children, ...rest }: BreadcrumbPageProps): ReactElement {
  return useBreadcrumbPart('page', 'span', getBreadcrumbProps().page, {
    render,
    ref,
    children,
    rest,
    reserved: ['aria-current'],
  });
}

/**
 * The current page, as text. It renders a `<span>` with `aria-current="page"`. It is not a link and takes no focus.
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Breadcrumb.Page>Orders</Breadcrumb.Page>
 * @cckPart page
 * @param props - The Page props.
 * @returns The rendered element.
 */
export const BreadcrumbPage: BreadcrumbPart<BreadcrumbPageProps> = Object.assign(BreadcrumbPageImpl, {
  displayName: 'Breadcrumb.Page',
});
