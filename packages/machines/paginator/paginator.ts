import { dataAttr } from '@cocokits/utils';
import { paginatorAnatomy } from './paginator.anatomy';
import type {
  PaginatorButtonProps,
  PaginatorControl,
  PaginatorControlsNames,
  PaginatorControlsProps,
  PaginatorItemProps,
  PaginatorLabels,
  PaginatorPageItem,
  PaginatorParts,
  PaginatorRangeDetails,
  PaginatorState,
} from './paginator.types';

/** The page size when neither the instance, the config nor the options give one. */
const FALLBACK_PAGE_SIZE = 50;

/** Writes `value` as a number of the default texts: no locale, for a caller without one. */
const identity = (value: number): string => String(value);

/**
 * The built-in texts. The two functions write numbers with `format`, so the app's locale reaches them.
 * `range` prints `"<start>–<end> of <length>"`, and `"0 of <length>"` when there is nothing to show.
 */
export const PAGINATOR_DEFAULT_LABELS: PaginatorLabels = {
  controls: 'Pagination',
  pageSize: 'Items per page',
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  page: ({ page, format }) => `Page ${format(page)}`,
  range: ({ start, end, length, pageSize, format }) =>
    length <= 0 || pageSize <= 0 ? `0 of ${format(length)}` : `${format(start)}–${format(end)} of ${format(length)}`,
};

/**
 * The count of pages.
 *
 * @param length - The count of all items.
 * @param pageSize - Items per page.
 * @returns `ceil(length / pageSize)`; 0 when `pageSize` is 0 or less, or `length` is 0 or less.
 */
export function getPageCount(length: number, pageSize: number): number {
  return pageSize <= 0 || length <= 0 ? 0 : Math.ceil(length / pageSize);
}

const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(to - from + 1, 0) }, (_, index) => from + index);

const pages = (indexes: readonly number[]): PaginatorPageItem[] =>
  indexes.map((pageIndex) => ({ type: 'page', pageIndex }));

/**
 * Lists the page items to draw. Without edges: a window of `2 * siblingCount + 1` pages around the current
 * page, shifted to stay inside the range. With edges: the first and last page always, the window between,
 * and an ellipsis where pages are skipped; the count stays `2 * siblingCount + 5` while there are that many
 * pages. A page index outside the range is treated as the nearest page. The edge rule is the one of the MUI
 * `usePagination`, with one boundary page and a skipped single page shown as a page.
 *
 * @param pageIndex - The current page, 0-based.
 * @param pageCount - The count of pages.
 * @param siblingCount - Pages on each side of the current one.
 * @param showEdges - Always show the first and the last page.
 * @returns The items in order; `[]` for 0 pages.
 */
export function getPageItems(
  pageIndex: number,
  pageCount: number,
  siblingCount: number,
  showEdges: boolean,
): PaginatorPageItem[] {
  if (pageCount <= 0) return [];
  const sibling = Math.max(Math.floor(siblingCount), 0);
  const current = Math.min(Math.max(pageIndex, 0), pageCount - 1);
  const last = pageCount - 1;
  const windowSize = 2 * sibling + 1;
  if (!showEdges) {
    const start = Math.min(Math.max(current - sibling, 0), Math.max(pageCount - windowSize, 0));
    return pages(range(start, Math.min(start + windowSize - 1, last)));
  }
  if (pageCount <= windowSize + 4) return pages(range(0, last));
  // The window sits between index 2 and `last - 2`, so one slot each side holds an ellipsis or a page.
  const windowStart = Math.max(Math.min(current - sibling, last - 2 - 2 * sibling), 2);
  const windowEnd = windowStart + 2 * sibling;
  const ellipsis: PaginatorPageItem = { type: 'ellipsis' };
  return [
    ...pages([0]),
    ...(windowStart > 2 ? [ellipsis] : pages([1])),
    ...pages(range(windowStart, windowEnd)),
    ...(windowEnd < last - 2 ? [ellipsis] : pages([last - 1])),
    ...pages([last]),
  ];
}

/**
 * The page that keeps the first shown item on screen after the page size changed.
 *
 * @param pageIndex - The current page, 0-based.
 * @param previousPageSize - The page size before.
 * @param pageSize - The new page size.
 * @returns `floor(pageIndex * previousPageSize / pageSize)`; `pageIndex` when `pageSize` is 0 or less.
 */
export function getPageIndexAfterPageSizeChange(pageIndex: number, previousPageSize: number, pageSize: number): number {
  return pageSize <= 0 ? pageIndex : Math.floor((pageIndex * previousPageSize) / pageSize);
}

/**
 * The page sizes the Select offers.
 *
 * @param pageSizeOptions - The options of the app.
 * @param pageSize - The current page size.
 * @returns The options, sorted ascending, without repeats, with `pageSize` added when it is missing.
 */
export function getDisplayedPageSizeOptions(pageSizeOptions: readonly number[], pageSize: number): number[] {
  return [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);
}

/**
 * Picks the page size: the instance value, else the config value, else the first option, else 50.
 *
 * @param instance - The value of the instance, when set.
 * @param config - The value of the config, when set.
 * @param pageSizeOptions - The options; the first one is the fallback.
 * @returns The page size.
 */
export function resolvePageSize(
  instance: number | undefined,
  config: number | undefined,
  pageSizeOptions: readonly number[] = [],
): number {
  return instance ?? config ?? pageSizeOptions[0] ?? FALLBACK_PAGE_SIZE;
}

/**
 * The details the range text is made from. No clamp: a page index beyond the last page gives the raw start,
 * and `end` is `start + pageSize - 1`.
 *
 * @param pageIndex - The current page, 0-based.
 * @param pageSize - Items per page.
 * @param length - The count of all items.
 * @param format - Formats a number for the locale; the identity text when left out.
 * @returns The details for `labels.range`.
 */
export function getRangeDetails(
  pageIndex: number,
  pageSize: number,
  length: number,
  format: (value: number) => string = identity,
): PaginatorRangeDetails {
  const startIndex = pageIndex * pageSize;
  const endIndex = startIndex < length ? Math.min(startIndex + pageSize, length) : startIndex + pageSize;
  return {
    start: startIndex + 1,
    end: endIndex,
    length,
    pageIndex,
    pageSize,
    pageCount: getPageCount(length, pageSize),
    format,
  };
}

/**
 * The page a press goes to.
 *
 * @param target - A control, or the page index of an item.
 * @param pageIndex - The current page, 0-based.
 * @param pageCount - The count of pages.
 * @returns The new page index, or `null` when the press does nothing: the control cannot move, or the item is
 *   the current page.
 */
export function getPageTarget(target: PaginatorControl | number, pageIndex: number, pageCount: number): number | null {
  const atStart = pageIndex <= 0;
  const atEnd = pageIndex >= pageCount - 1;
  switch (target) {
    case 'first':
      return atStart ? null : 0;
    case 'previous':
      return atStart ? null : pageIndex - 1;
    case 'next':
      return atEnd ? null : pageIndex + 1;
    case 'last':
      return atEnd ? null : pageCount - 1;
    default:
      return target === pageIndex ? null : target;
  }
}

function buttonProps(className: string, name: string, disabled: boolean): PaginatorButtonProps {
  return {
    class: className,
    type: 'button',
    'aria-label': name,
    'aria-disabled': disabled ? 'true' : undefined,
    tabIndex: disabled ? -1 : undefined,
    'data-disabled': dataAttr(disabled),
  };
}

function controlsProps(className: string, label: string, names: PaginatorControlsNames = {}): PaginatorControlsProps {
  const labelledby = names['aria-labelledby'];
  return {
    class: className,
    'aria-label': labelledby === undefined ? (names['aria-label'] ?? label) : undefined,
    'aria-labelledby': labelledby,
  };
}

/**
 * Computes the props of every Paginator part. Pure: no DOM, same result on the server and the client. The
 * machine has no state of its own: the two models live in the adapter. A disabled control keeps focus
 * (`aria-disabled`, `tabIndex` -1, no native `disabled`), so a control that becomes disabled while it has
 * focus does not lose it. The click of a disabled control is ignored by the adapter through `getPageTarget`
 * and the `disabled` state.
 *
 * @param state - The page, the page count, the texts and the number formatter.
 * @returns The props of the fixed parts and functions for the parts that vary.
 */
export function getPaginatorProps({
  pageIndex,
  pageCount,
  disabled = false,
  labels,
  format,
}: PaginatorState): PaginatorParts {
  const { classes } = paginatorAnatomy;
  const controlNames: Readonly<Record<PaginatorControl, string>> = {
    first: labels.firstPage,
    previous: labels.previousPage,
    next: labels.nextPage,
    last: labels.lastPage,
  };
  return {
    root: { class: classes.root, 'data-disabled': dataAttr(disabled) },
    pageSizeLabel: { class: classes.pageSizeLabel, 'aria-hidden': 'true' },
    pageSize: { class: classes.pageSize },
    rangeLabel: {
      class: classes.rangeLabel,
      role: 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    },
    controls: (names) => controlsProps(classes.controls, labels.controls, names),
    control: (control) =>
      buttonProps(
        classes[control],
        controlNames[control],
        disabled || getPageTarget(control, pageIndex, pageCount) === null,
      ),
    list: { class: classes.list },
    item: (index): PaginatorItemProps => {
      const current = index === pageIndex;
      return {
        ...buttonProps(classes.item, labels.page({ pageIndex: index, page: index + 1, current, format }), disabled),
        'aria-current': current ? 'page' : undefined,
        'data-current': dataAttr(current),
      };
    },
    ellipsis: { class: classes.ellipsis, 'aria-hidden': 'true' },
  };
}
