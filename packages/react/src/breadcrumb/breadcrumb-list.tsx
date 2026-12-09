'use client';

import type { ReactElement } from 'react';
import { getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import type { BreadcrumbListProps, BreadcrumbPart } from './breadcrumb.types';
import { useBreadcrumbPart } from './use-breadcrumb-part';

function BreadcrumbListImpl({ render, ref, children, ...rest }: BreadcrumbListProps): ReactElement {
  return useBreadcrumbPart('list', 'ol', getBreadcrumbProps().list, { render, ref, children, rest });
}

/**
 * The ordered trail. It renders an `<ol>` that holds the items and the separators only. Native `ol` props pass
 * through, and `ref` reaches the element.
 *
 * @example
 * <Breadcrumb.List>
 *   <Breadcrumb.Item>...</Breadcrumb.Item>
 *   <Breadcrumb.Separator />
 *   <Breadcrumb.Item>...</Breadcrumb.Item>
 * </Breadcrumb.List>
 * @cckPart list
 * @param props - The List props.
 * @returns The rendered element.
 */
export const BreadcrumbList: BreadcrumbPart<BreadcrumbListProps> = Object.assign(BreadcrumbListImpl, {
  displayName: 'Breadcrumb.List',
});
