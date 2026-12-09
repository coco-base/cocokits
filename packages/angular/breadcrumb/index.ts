import { CckBreadcrumb } from './breadcrumb';
import { CckBreadcrumbEllipsis, CckBreadcrumbSeparator } from './breadcrumb-marks';
import { CckBreadcrumbItem, CckBreadcrumbLink, CckBreadcrumbList, CckBreadcrumbPage } from './breadcrumb-parts';

export { CckBreadcrumb } from './breadcrumb';
export { CckBreadcrumbItem, CckBreadcrumbLink, CckBreadcrumbList, CckBreadcrumbPage } from './breadcrumb-parts';
export { CckBreadcrumbEllipsis, CckBreadcrumbSeparator } from './breadcrumb-marks';
export { CCK_BREADCRUMB_CONFIG, provideCckBreadcrumbConfig } from './breadcrumb-config';
export type { CckBreadcrumbConfig } from './breadcrumb-config';
export type { BreadcrumbLabels } from '@cocokits/machines/breadcrumb';

/**
 * Everything you need to write a Breadcrumb in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckBreadcrumbImports]
 */
export const CckBreadcrumbImports = [
  CckBreadcrumb,
  CckBreadcrumbList,
  CckBreadcrumbItem,
  CckBreadcrumbLink,
  CckBreadcrumbPage,
  CckBreadcrumbSeparator,
  CckBreadcrumbEllipsis,
] as const;
