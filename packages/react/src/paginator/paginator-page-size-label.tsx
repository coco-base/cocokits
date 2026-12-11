'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorPart, PaginatorPageSizeLabelProps, PaginatorRenderProps } from './paginator.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function PaginatorPageSizeLabelImpl({ render, ref, ...rest }: PaginatorPageSizeLabelProps): ReactElement {
  const { parts, theme, labels } = usePaginatorContext('Paginator.PageSizeLabel');
  const props = usePaginatorPartProps({
    ours: { ...theme.pageSizeLabel, ...toReactProps(parts.pageSizeLabel), children: labels.pageSize },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<PaginatorRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The visible text of the page-size control, such as "Items per page". It renders a `<span aria-hidden="true">`, so
 * the Select is not read twice: the Select is named by the same text. The text is `labels.pageSize`, and the part
 * takes no children.
 *
 * @example
 * <Paginator.PageSizeLabel />
 * @cckPart pageSizeLabel
 * @param props - The PageSizeLabel props.
 * @returns The rendered span.
 */
export const PaginatorPageSizeLabel: PaginatorPart<PaginatorPageSizeLabelProps> = Object.assign(
  PaginatorPageSizeLabelImpl,
  { displayName: 'Paginator.PageSizeLabel' },
);
