'use client';

import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { formatNumber } from '@cocokits/cdk/i18n';
import {
  PAGINATOR_DEFAULT_LABELS,
  getDisplayedPageSizeOptions,
  getPageCount,
  getPageIndexAfterPageSizeChange,
  getPageItems,
  getPageTarget,
  getPageWindowStart,
  getPaginatorProps,
  paginatorAnatomy,
  resolvePageSize,
  type PaginatorLabels,
} from '@cocokits/machines/paginator';
import { toReactProps, useLocale, useThemeAttrs } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useControllableState } from '../internal/use-controllable-state';
import { PaginatorContext, type PaginatorContextValue } from './paginator-context';
import { usePaginatorConfig } from './paginator-config';
import { usePaginatorPartProps } from './use-paginator-part';
import type {
  PaginatorChangeDetails,
  PaginatorPart,
  PaginatorRenderProps,
  PaginatorRootProps,
  PaginatorRootState,
} from './paginator.types';

function PaginatorRootImpl({
  pageIndex: pageIndexProp,
  defaultPageIndex = 0,
  onPageIndexChange,
  pageSize: pageSizeProp,
  defaultPageSize,
  onPageSizeChange,
  length = 0,
  pageSizeOptions,
  siblingCount,
  showEdges,
  disabled = false,
  labels: labelsProp,
  render,
  ref,
  children,
  ...rest
}: PaginatorRootProps): ReactElement {
  const config = usePaginatorConfig({ pageSizeOptions, siblingCount, showEdges, labels: labelsProp });
  const locale = useLocale();
  const format = useCallback((value: number) => formatNumber(value, locale), [locale]);
  const configLabels = config.labels;
  const labels = useMemo<PaginatorLabels>(() => ({ ...PAGINATOR_DEFAULT_LABELS, ...configLabels }), [configLabels]);

  const [rawPageIndex, setPageIndex] = useControllableState<number, PaginatorChangeDetails>({
    value: pageIndexProp,
    defaultValue: defaultPageIndex,
    onChange: onPageIndexChange,
    name: '<Paginator.Root pageIndex>',
  });
  // `undefined` until the user picks a size: the size then follows the config and the options.
  const [ownPageSize, setPageSize] = useControllableState<number | undefined, PaginatorChangeDetails>({
    value: pageSizeProp,
    defaultValue: defaultPageSize,
    onChange: onPageSizeChange as ((pageSize: number | undefined, details: PaginatorChangeDetails) => void) | undefined,
    name: '<Paginator.Root pageSize>',
  });
  const pageSize = resolvePageSize(ownPageSize, config.pageSize, config.pageSizeOptions);
  const pageIndex = Math.max(rawPageIndex, 0);
  const pageCount = getPageCount(length, pageSize);

  // The window of the last press, written only by presses (never during render), so the server and the first client
  // draw agree. Each draw keeps it while it draws the current page.
  const [windowStart, setWindowStart] = useState<number | undefined>(undefined);
  const { siblingCount: siblings, showEdges: edges } = config;
  const drawnStart = getPageWindowStart(pageIndex, pageCount, siblings, edges, windowStart);

  const press = useCallback<PaginatorContextValue['press']>(
    (target, event) => {
      const next = getPageTarget(target, pageIndex, pageCount);
      if (disabled || next === null) return;
      setWindowStart(getPageWindowStart(next, pageCount, siblings, edges, drawnStart));
      setPageIndex(next, { reason: 'user', event });
    },
    [disabled, pageIndex, pageCount, siblings, edges, drawnStart, setWindowStart, setPageIndex],
  );

  // The page size first, then the page when it moved, so the first shown item stays on the page.
  const pickPageSize = useCallback<PaginatorContextValue['pickPageSize']>(
    (next, event) => {
      if (disabled || next === pageSize) return;
      const nextIndex = getPageIndexAfterPageSizeChange(pageIndex, pageSize, next);
      setWindowStart(getPageWindowStart(nextIndex, getPageCount(length, next), siblings, edges, drawnStart));
      setPageSize(next, { reason: 'user', event });
      if (nextIndex !== pageIndex) setPageIndex(nextIndex, { reason: 'user', event });
    },
    [disabled, length, pageIndex, pageSize, siblings, edges, drawnStart, setWindowStart, setPageIndex, setPageSize],
  );

  const theme = useThemeAttrs(paginatorAnatomy);
  const parts = getPaginatorProps({ pageIndex, pageCount, disabled, labels, format });
  const items = getPageItems(pageIndex, pageCount, siblings, edges, drawnStart);
  const displayedOptions = getDisplayedPageSizeOptions(config.pageSizeOptions, pageSize);

  const context: PaginatorContextValue = {
    pageIndex,
    pageSize,
    pageCount,
    length,
    pageSizeOptions: displayedOptions,
    items,
    disabled,
    labels,
    format,
    parts,
    theme,
    press,
    pickPageSize,
  };

  const props = usePaginatorPartProps({
    ours: { ...theme.root, ...toReactProps(parts.root) },
    rest: { ...rest, children },
    reserved: ['data-disabled'],
    ref,
    render,
  });
  const state: PaginatorRootState = { pageIndex, pageSize, pageCount, disabled };
  return (
    <PaginatorContext.Provider value={context}>
      {renderElement<PaginatorRenderProps, PaginatorRootState>(render, 'div', props, state)}
    </PaginatorContext.Provider>
  );
}

/**
 * Moves through a long list in pages. It renders a `<div>` with no role and holds the other parts, in the order you
 * write them. It has the page (`pageIndex`, 0-based), the page size and the count of items (`length`).
 *
 * `pageIndex` and `pageSize` are each controlled with a prop and a callback, or uncontrolled with a start value. A
 * callback runs only on a user action. When the user picks another page size, `onPageSizeChange` runs first, then
 * `onPageIndexChange` when the page moved with it.
 *
 * Numbers and texts follow the app-wide `locale` and the `labels`. Native `div` props pass through, and `ref` reaches
 * the element.
 *
 * @example
 * <Paginator.Root length={237} pageSizeOptions={[10, 25, 50]} defaultPageSize={10}>
 *   <Paginator.PageSizeLabel />
 *   <Paginator.PageSize />
 *   <Paginator.RangeLabel />
 *   <Paginator.Controls>
 *     <Paginator.Previous />
 *     <Paginator.Next />
 *   </Paginator.Controls>
 * </Paginator.Root>
 * @example
 * <Paginator.Root length={237} showEdges>
 *   <Paginator.Controls>
 *     <Paginator.First />
 *     <Paginator.Previous />
 *     <Paginator.List>
 *       {({ items }) =>
 *         items.map((item, index) =>
 *           item.type === 'page' ? (
 *             <Paginator.Item key={item.pageIndex} pageIndex={item.pageIndex} />
 *           ) : (
 *             <Paginator.Ellipsis key={index} />
 *           ),
 *         )
 *       }
 *     </Paginator.List>
 *     <Paginator.Next />
 *     <Paginator.Last />
 *   </Paginator.Controls>
 * </Paginator.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const PaginatorRoot: PaginatorPart<PaginatorRootProps> = Object.assign(PaginatorRootImpl, {
  displayName: 'Paginator.Root',
});
