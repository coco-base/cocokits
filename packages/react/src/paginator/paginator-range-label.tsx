'use client';

import type { ReactElement } from 'react';
import { getRangeDetails } from '@cocokits/machines/paginator';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorPart, PaginatorRangeLabelProps, PaginatorRenderProps } from './paginator.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['role', 'aria-live', 'aria-atomic'];

function PaginatorRangeLabelImpl({ render, ref, ...rest }: PaginatorRangeLabelProps): ReactElement {
  const { parts, theme, labels, pageIndex, pageSize, length, format } = usePaginatorContext('Paginator.RangeLabel');
  const props = usePaginatorPartProps({
    ours: {
      ...theme.rangeLabel,
      ...toReactProps(parts.rangeLabel),
      children: labels.range(getRangeDetails(pageIndex, pageSize, length, format)),
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<PaginatorRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * The range that shows, such as "1–10 of 237". It renders a `<div>` that is a polite status, so a change of the
 * range is announced. The text is `labels.range`, and the part takes no children.
 *
 * @example
 * <Paginator.RangeLabel />
 * @cckPart rangeLabel
 * @param props - The RangeLabel props.
 * @returns The rendered div.
 */
export const PaginatorRangeLabel: PaginatorPart<PaginatorRangeLabelProps> = Object.assign(PaginatorRangeLabelImpl, {
  displayName: 'Paginator.RangeLabel',
});
