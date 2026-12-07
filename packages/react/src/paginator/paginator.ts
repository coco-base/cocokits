import { PaginatorEllipsis } from './paginator-ellipsis';
import { PaginatorFirst } from './paginator-first';
import { PaginatorItem } from './paginator-item';
import { PaginatorLast } from './paginator-last';
import { PaginatorList } from './paginator-list';
import { PaginatorNext } from './paginator-next';
import { PaginatorPageSize } from './paginator-page-size';
import { PaginatorPageSizeLabel } from './paginator-page-size-label';
import { PaginatorPrevious } from './paginator-previous';
import { PaginatorRangeLabel } from './paginator-range-label';
import { PaginatorControls } from './paginator-controls';
import { PaginatorRoot } from './paginator-root';
import type {
  PaginatorControlProps,
  PaginatorControlsProps,
  PaginatorEllipsisProps,
  PaginatorItemProps,
  PaginatorListProps,
  PaginatorPageSizeLabelProps,
  PaginatorPageSizeProps,
  PaginatorPart,
  PaginatorRangeLabelProps,
  PaginatorRootProps,
} from './paginator.types';

/** The shape of the {@link Paginator} namespace. */
interface PaginatorNamespace {
  readonly Root: PaginatorPart<PaginatorRootProps>;
  readonly PageSizeLabel: PaginatorPart<PaginatorPageSizeLabelProps>;
  readonly PageSize: PaginatorPart<PaginatorPageSizeProps>;
  readonly RangeLabel: PaginatorPart<PaginatorRangeLabelProps>;
  readonly Controls: PaginatorPart<PaginatorControlsProps>;
  readonly First: PaginatorPart<PaginatorControlProps>;
  readonly Previous: PaginatorPart<PaginatorControlProps>;
  readonly Next: PaginatorPart<PaginatorControlProps>;
  readonly Last: PaginatorPart<PaginatorControlProps>;
  readonly List: PaginatorPart<PaginatorListProps>;
  readonly Item: PaginatorPart<PaginatorItemProps>;
  readonly Ellipsis: PaginatorPart<PaginatorEllipsisProps>;
}

/**
 * The Paginator parts as a namespace: `Paginator.Root`, `Paginator.PageSizeLabel`, `Paginator.PageSize`,
 * `Paginator.RangeLabel`, `Paginator.Controls`, `Paginator.First`, `Paginator.Previous`, `Paginator.Next`,
 * `Paginator.Last`, `Paginator.List`, `Paginator.Item` and `Paginator.Ellipsis`. A page-size select, a range label
 * and first, previous, next, last and numbered page controls.
 */
export const Paginator: PaginatorNamespace = {
  Root: PaginatorRoot,
  PageSizeLabel: PaginatorPageSizeLabel,
  PageSize: PaginatorPageSize,
  RangeLabel: PaginatorRangeLabel,
  Controls: PaginatorControls,
  First: PaginatorFirst,
  Previous: PaginatorPrevious,
  Next: PaginatorNext,
  Last: PaginatorLast,
  List: PaginatorList,
  Item: PaginatorItem,
  Ellipsis: PaginatorEllipsis,
};
