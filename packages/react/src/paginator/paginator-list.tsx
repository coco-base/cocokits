'use client';

import type { ReactElement, ReactNode } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { PaginatorEllipsis } from './paginator-ellipsis';
import { usePaginatorContext } from './paginator-context';
import { PaginatorItem } from './paginator-item';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorListProps, PaginatorPart, PaginatorRenderProps } from './paginator.types';

function PaginatorListImpl({ render, ref, children, ...rest }: PaginatorListProps): ReactElement {
  const { parts, theme, items } = usePaginatorContext('Paginator.List');
  let content: ReactNode;
  if (typeof children === 'function') content = children({ items });
  else if (children !== undefined) content = children;
  else {
    content = items.map((item, position) =>
      item.type === 'page' ? (
        <PaginatorItem key={`page-${String(item.pageIndex)}`} pageIndex={item.pageIndex} />
      ) : (
        <PaginatorEllipsis key={`ellipsis-${String(position)}`} />
      ),
    );
  }
  const props = usePaginatorPartProps({
    ours: { ...theme.list, ...toReactProps(parts.list), children: content },
    rest,
    reserved: [],
    ref,
    render,
  });
  return renderElement<PaginatorRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * The group of page items and ellipses. It renders a `<div>` with no role. Without children it draws the items for
 * the current page.
 *
 * @remarks
 * Give it a function of `{ items }` (a list of pages and ellipses) to draw your own, or any nodes.
 *
 * @example
 * <Paginator.List />
 * @cckPart list
 * @param props - The List props.
 * @returns The rendered div.
 */
export const PaginatorList: PaginatorPart<PaginatorListProps> = Object.assign(PaginatorListImpl, {
  displayName: 'Paginator.List',
});
