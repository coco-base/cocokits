'use client';

import type { ReactElement } from 'react';
import { getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import type { BreadcrumbLinkProps, BreadcrumbPart } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbLinkImpl({ render, ref, children, ...rest }: BreadcrumbLinkProps): ReactElement {
  return useBreadcrumbPart('link', 'a', getBreadcrumbProps().link, { render, ref, children, rest });
}

/**
 * A link to a parent page. It renders an `<a>`, or a router link with `render`. Native `a` props pass through, and
 * `ref` reaches the element.
 *
 * @remarks The base adds no ARIA to it. An icon-only link needs a name: set `aria-label`. To keep the current page as
 * a link, write `aria-current="page"` on it yourself.
 *
 * @example
 * <Breadcrumb.Link href="/orders">Orders</Breadcrumb.Link>
 * @cckPart link
 * @param props - The Link props.
 * @returns The rendered element.
 */
export const BreadcrumbLink: BreadcrumbPart<BreadcrumbLinkProps> = Object.assign(BreadcrumbLinkImpl, {
  displayName: 'Breadcrumb.Link',
});
