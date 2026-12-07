'use client';

import type { ReactElement } from 'react';
import { PaginatorControlButton } from './paginator-control-button';
import type { PaginatorControlProps, PaginatorPart } from './paginator.types';

function PaginatorPreviousImpl(props: PaginatorControlProps): ReactElement {
  return <PaginatorControlButton control="previous" props={props} />;
}

/**
 * The button that goes to the previous page. It renders a `<button type="button">` named by `labels.previousPage` with the
 * `chevron-left` icon. Content you give it replaces the icon.
 *
 * On the first page (and with `disabled` on the Root) it gets `aria-disabled="true"`, `tabindex="-1"` and
 * `data-disabled`, and keeps focus; a press does nothing.
 *
 * @example
 * <Paginator.Previous />
 * @cckPart previous
 * @param props - The Previous props.
 * @returns The rendered button.
 */
export const PaginatorPrevious: PaginatorPart<PaginatorControlProps> = Object.assign(PaginatorPreviousImpl, {
  displayName: 'Paginator.Previous',
});
