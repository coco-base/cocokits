'use client';

import type { ReactElement } from 'react';
import { PaginatorControlButton } from './paginator-control-button';
import type { PaginatorControlProps, PaginatorPart } from './paginator.types';

function PaginatorLastImpl(props: PaginatorControlProps): ReactElement {
  return <PaginatorControlButton control="last" props={props} />;
}

/**
 * The button that goes to the last page. It renders a `<button type="button">` named by `labels.lastPage` with the
 * `chevrons-right` icon. Content you give it replaces the icon.
 *
 * On the last page (and with `disabled` on the Root) it gets `aria-disabled="true"`, `tabindex="-1"` and
 * `data-disabled`, and keeps focus; a press does nothing.
 *
 * @example
 * <Paginator.Last />
 * @cckPart last
 * @param props - The Last props.
 * @returns The rendered button.
 */
export const PaginatorLast: PaginatorPart<PaginatorControlProps> = Object.assign(PaginatorLastImpl, {
  displayName: 'Paginator.Last',
});
