'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { renderElement } from '../internal/render-element';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorItemProps, PaginatorItemState, PaginatorPart, PaginatorRenderProps } from './paginator.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['type', 'aria-label', 'aria-disabled', 'aria-current', 'tabIndex', 'data-disabled', 'data-current'];

function PaginatorItemImpl({ pageIndex: index, render, ref, children, ...rest }: PaginatorItemProps): ReactElement {
  const { parts, theme, format, press } = usePaginatorContext('Paginator.Item');
  const machine = parts.item(index);
  const props = usePaginatorPartProps({
    ours: {
      ...theme.item,
      ...toReactProps(machine),
      onClick: (event: { nativeEvent: Event; defaultPrevented: boolean }) => {
        if (event.defaultPrevented) return;
        press(index, event.nativeEvent);
      },
      children: hasContent(children) ? children : format(index + 1),
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  const state: PaginatorItemState = {
    current: machine['data-current'] !== undefined,
    disabled: machine['aria-disabled'] === 'true',
  };
  return renderElement<PaginatorRenderProps, PaginatorItemState>(render, 'button', props, state);
}

/**
 * The button of one page. It renders a `<button type="button">` named by `labels.page`, such as "Page 3", with the
 * page number as its text. The current page has `aria-current="page"` and `data-current`.
 *
 * Content you give it replaces the number. A press on the current item does nothing. With `disabled` on the Root the
 * item, the current one too, gets `aria-disabled="true"`, `tabindex="-1"` and `data-disabled`, and keeps focus.
 *
 * @example
 * <Paginator.Item pageIndex={2} />
 * @cckPart item
 * @param props - The Item props.
 * @returns The rendered button.
 */
export const PaginatorItem: PaginatorPart<PaginatorItemProps> = Object.assign(PaginatorItemImpl, {
  displayName: 'Paginator.Item',
});
