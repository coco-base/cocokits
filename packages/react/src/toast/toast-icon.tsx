'use client';

import { type ReactElement } from 'react';
import { getToastProps, toastAnatomy } from '@cocokits/machines/toast';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { SvgIcon } from '../svg-icon';
import { useToastRootContext } from './toast-context';
import { useToastPartRef } from './use-toast-part-ref';
import type { ToastIconProps, ToastPart, ToastRenderProps, ToastState } from './toast.types';

function ToastIconImpl({ render, children, ref, ...rest }: ToastIconProps): ReactElement | null {
  const { toast } = useToastRootContext('Toast.Icon');
  const themeAttrs = useThemeAttrs(toastAnatomy).icon;
  const mergedRef = useToastPartRef(ref, render);
  const own = hasContent(children);
  if (!own && toast.icon === undefined) return null;
  const { icon } = getToastProps({ toast }, () => undefined);
  const ours = {
    ...themeAttrs,
    ...toReactProps(icon),
    ref: mergedRef,
    children: own ? children : <SvgIcon iconName={toast.icon} />,
  };
  const props = mergeProps(ours, rest) as unknown as ToastRenderProps;
  const state: ToastState = { open: toast.open, limited: toast.limited };
  return renderElement<ToastRenderProps, ToastState>(render, 'span', props, state);
}

/**
 * The icon before the text. It renders a `<span aria-hidden="true">`, so the meaning must be in the text. Without
 * content it shows the registered icon named by the `icon` of the toast, and it renders nothing when the toast has
 * none.
 *
 * @example
 * <Toast.Icon />
 * @cckPart icon
 * @param props - The Icon props.
 * @returns The rendered element, or nothing.
 */
export const ToastIcon: ToastPart<ToastIconProps> = Object.assign(ToastIconImpl, {
  displayName: 'Toast.Icon',
});
