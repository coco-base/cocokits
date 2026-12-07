import { CckPaginator } from './paginator';

export { CckPaginator } from './paginator';
export { CCK_PAGINATOR_CONFIG, provideCckPaginatorConfig } from './paginator-config';
export type { CckPaginatorConfig } from './paginator-config';
export type {
  PaginatorChangeReason,
  PaginatorLabels,
  PaginatorPageDetails,
  PaginatorPageItem,
  PaginatorRangeDetails,
} from '@cocokits/machines/paginator';

/**
 * Everything you need to write a Paginator in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckPaginatorImports]
 */
export const CckPaginatorImports = [CckPaginator] as const;
