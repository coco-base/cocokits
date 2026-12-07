'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorControlsProps, PaginatorPart, PaginatorRenderProps } from './paginator.types';

function PaginatorControlsImpl({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  render,
  ref,
  ...rest
}: PaginatorControlsProps): ReactElement {
  const { parts, theme } = usePaginatorContext('Paginator.Controls');
  const props = usePaginatorPartProps({
    ours: {
      ...theme.controls,
      ...toReactProps(parts.controls({ 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby })),
    },
    rest,
    reserved: [],
    ref,
    render,
  });
  return renderElement<PaginatorRenderProps, undefined>(render, 'nav', props, undefined);
}

/**
 * The navigation landmark of the paginator. It renders a `<nav>` that holds the first, previous, list, next and last
 * parts. It is named by `labels.controls`, such as "Pagination".
 *
 * @remarks
 * With more than one paginator on a page, give each one its own `aria-label` or `aria-labelledby`.
 *
 * @example
 * <Paginator.Controls aria-label="Orders">
 *   <Paginator.Previous />
 *   <Paginator.List />
 *   <Paginator.Next />
 * </Paginator.Controls>
 * @cckPart controls
 * @param props - The Controls props.
 * @returns The rendered nav.
 */
export const PaginatorControls: PaginatorPart<PaginatorControlsProps> = Object.assign(PaginatorControlsImpl, {
  displayName: 'Paginator.Controls',
});
