import { Paginator as BasePaginator } from '@cocokits/react/paginator';
import { PaginatorPageSize, type PaginatorPageSizeComponent } from './paginator-page-size';
import { PaginatorRoot, type PaginatorRootComponent } from './paginator-root';

/** The cocokits {@link Paginator} parts: the themed `Root` and `PageSize` and the base parts. */
interface PaginatorNamespace {
  readonly Root: PaginatorRootComponent;
  readonly PageSizeLabel: typeof BasePaginator.PageSizeLabel;
  readonly PageSize: PaginatorPageSizeComponent;
  readonly RangeLabel: typeof BasePaginator.RangeLabel;
  readonly Controls: typeof BasePaginator.Controls;
  readonly First: typeof BasePaginator.First;
  readonly Previous: typeof BasePaginator.Previous;
  readonly Next: typeof BasePaginator.Next;
  readonly Last: typeof BasePaginator.Last;
  readonly List: typeof BasePaginator.List;
  readonly Item: typeof BasePaginator.Item;
  readonly Ellipsis: typeof BasePaginator.Ellipsis;
}

/**
 * The cocokits Paginator as a namespace: the themed `Paginator.Root` and `Paginator.PageSize` and the base
 * `Paginator.PageSizeLabel`, `Paginator.RangeLabel`, `Paginator.Controls`, `Paginator.First`, `Paginator.Previous`,
 * `Paginator.Next`, `Paginator.Last`, `Paginator.List`, `Paginator.Item` and `Paginator.Ellipsis`. The root takes
 * `size`; the page-size Select follows it.
 */
export const Paginator: PaginatorNamespace = {
  Root: PaginatorRoot,
  PageSizeLabel: BasePaginator.PageSizeLabel,
  PageSize: PaginatorPageSize,
  RangeLabel: BasePaginator.RangeLabel,
  Controls: BasePaginator.Controls,
  First: BasePaginator.First,
  Previous: BasePaginator.Previous,
  Next: BasePaginator.Next,
  Last: BasePaginator.Last,
  List: BasePaginator.List,
  Item: BasePaginator.Item,
  Ellipsis: BasePaginator.Ellipsis,
};
