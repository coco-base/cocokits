'use client';

import type { ReactElement } from 'react';
import { BREADCRUMB_LABELS, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { useBreadcrumbConfig } from './breadcrumb-config';
import type { BreadcrumbPart, BreadcrumbRootProps } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbRootImpl({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  labels,
  render,
  ref,
  children,
  ...rest
}: BreadcrumbRootProps): ReactElement {
  const config = useBreadcrumbConfig({ labels });
  const { root } = getBreadcrumbProps({
    ariaLabel,
    ariaLabelledBy,
    labels: { ...BREADCRUMB_LABELS, ...config.labels },
  });
  // The name rule decides both attributes, so the author's values never reach the element a second time.
  return useBreadcrumbPart('root', 'nav', root, { render, ref, children, rest });
}

/**
 * The root of a Breadcrumb: a navigation landmark with a name. Write the list, the items, the links, the current
 * page, the separators and the ellipsis yourself. It renders a `<nav>`; native `nav` props pass through, and `ref`
 * reaches the element.
 *
 * The `nav` is named "Breadcrumb" unless you set `aria-label` or `aria-labelledby`. When a page has more than one
 * Breadcrumb, name each of them.
 *
 * @example
 * <Breadcrumb.Root aria-label="Folder path">
 *   <Breadcrumb.List>
 *     <Breadcrumb.Item>
 *       <Breadcrumb.Link href="/">Home</Breadcrumb.Link>
 *     </Breadcrumb.Item>
 *     <Breadcrumb.Separator />
 *     <Breadcrumb.Item>
 *       <Breadcrumb.Ellipsis />
 *     </Breadcrumb.Item>
 *     <Breadcrumb.Separator />
 *     <Breadcrumb.Item>
 *       <Breadcrumb.Page>Orders</Breadcrumb.Page>
 *     </Breadcrumb.Item>
 *   </Breadcrumb.List>
 * </Breadcrumb.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element.
 */
export const BreadcrumbRoot: BreadcrumbPart<BreadcrumbRootProps> = Object.assign(BreadcrumbRootImpl, {
  displayName: 'Breadcrumb.Root',
});
