'use client';

import type { ReactElement } from 'react';
import { PaginatorControlButton } from './paginator-control-button';
import type { PaginatorControlProps, PaginatorPart } from './paginator.types';

function PaginatorNextImpl(props: PaginatorControlProps): ReactElement {
  return <PaginatorControlButton control="next" props={props} />;
}

/**
 * The button that goes to the next page. It renders a `<button type="button">` named by `labels.nextPage` with the
 * `chevron-right` icon. Content you give it replaces the icon.
 *
 * On the last page (and with `disabled` on the Root) it gets `aria-disabled="true"`, `tabindex="-1"` and
 * `data-disabled`, and keeps focus; a press does nothing.
 *
 * @example
 * <Paginator.Next />
 * @cckPart next
 * @param props - The Next props.
 * @returns The rendered button.
 */
export const PaginatorNext: PaginatorPart<PaginatorControlProps> = Object.assign(PaginatorNextImpl, {
  displayName: 'Paginator.Next',
});
