'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { renderElement } from '../internal/render-element';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorEllipsisProps, PaginatorPart, PaginatorRenderProps } from './paginator.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['aria-hidden'];

function PaginatorEllipsisImpl({ render, ref, children, ...rest }: PaginatorEllipsisProps): ReactElement {
  const { parts, theme } = usePaginatorContext('Paginator.Ellipsis');
  const props = usePaginatorPartProps({
    ours: { ...theme.ellipsis, ...toReactProps(parts.ellipsis), children: hasContent(children) ? children : '…' },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<PaginatorRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The mark where pages are skipped in the list. It renders a `<span aria-hidden="true">` with "…". Content you give
 * it replaces the "…".
 *
 * @example
 * <Paginator.Ellipsis />
 * @cckPart ellipsis
 * @param props - The Ellipsis props.
 * @returns The rendered span.
 */
export const PaginatorEllipsis: PaginatorPart<PaginatorEllipsisProps> = Object.assign(PaginatorEllipsisImpl, {
  displayName: 'Paginator.Ellipsis',
});
