'use client';

import type { ReactElement } from 'react';
import { paginatorAnatomy, type PaginatorControl } from '@cocokits/machines/paginator';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorButtonState, PaginatorControlProps, PaginatorRenderProps } from './paginator.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['type', 'aria-label', 'aria-disabled', 'tabIndex', 'data-disabled'];

/** The button of first, previous, next and last: one implementation, the control names the part. */
export function PaginatorControlButton({
  control,
  props: { render, ref, children, ...rest },
}: {
  readonly control: PaginatorControl;
  readonly props: PaginatorControlProps;
}): ReactElement {
  const { parts, theme, press } = usePaginatorContext(
    `Paginator.${control.charAt(0).toUpperCase()}${control.slice(1)}`,
  );
  const machine = parts.control(control);
  const iconName = usePartIcon(paginatorAnatomy, control, children);
  const props = usePaginatorPartProps({
    ours: {
      ...theme[control],
      ...toReactProps(machine),
      onClick: (event: { nativeEvent: Event; defaultPrevented: boolean }) => {
        if (event.defaultPrevented) return;
        press(control, event.nativeEvent);
      },
      children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
    },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  const state: PaginatorButtonState = { disabled: machine['aria-disabled'] === 'true' };
  return renderElement<PaginatorRenderProps, PaginatorButtonState>(render, 'button', props, state);
}
