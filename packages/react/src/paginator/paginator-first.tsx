'use client';

import type { ReactElement } from 'react';
import { PaginatorControlButton } from './paginator-control-button';
import type { PaginatorControlProps, PaginatorPart } from './paginator.types';

function PaginatorFirstImpl(props: PaginatorControlProps): ReactElement {
  return <PaginatorControlButton control="first" props={props} />;
}

/**
 * The button that goes to the first page. It renders a `<button type="button">` named by `labels.firstPage` with the
 * `chevrons-left` icon. Content you give it replaces the icon.
 *
 * On the first page (and with `disabled` on the Root) it gets `aria-disabled="true"`, `tabindex="-1"` and
 * `data-disabled`, and keeps focus; a press does nothing.
 *
 * @example
 * <Paginator.First />
 * @cckPart first
 * @param props - The First props.
 * @returns The rendered button.
 */
export const PaginatorFirst: PaginatorPart<PaginatorControlProps> = Object.assign(PaginatorFirstImpl, {
  displayName: 'Paginator.First',
});
