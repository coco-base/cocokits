'use client';

import { type MouseEvent, type ReactElement } from 'react';
import { getToastProps, toastAnatomy } from '@cocokits/machines/toast';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { nonNativeButtonProps, useElementKind } from '../internal/button-kind';
import { hasContent } from '../internal/has-content';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useToastRootContext } from './toast-context';
import { useToastPartRef } from './use-toast-part-ref';
import type { ToastActionProps, ToastPart, ToastRenderProps, ToastState } from './toast.types';

function ToastActionImpl({
  render,
  nativeButton = true,
  children,
  ref,
  ...rest
}: ToastActionProps): ReactElement | null {
  const { toast, send } = useToastRootContext('Toast.Action');
  const themeAttrs = useThemeAttrs(toastAnatomy).action;
  const mergedRef = useElementKind('Toast.Action', nativeButton, useToastPartRef(ref, render));
  if (!hasContent(children) && toast.actionProps === undefined) return null;
  const { action } = getToastProps({ toast }, send);
  const ours = {
    ...themeAttrs,
    ...toReactProps({ class: action.class, ...(nativeButton ? { type: action.type } : {}) }),
    ...(nativeButton ? {} : nonNativeButtonProps()),
    onClick: (event: MouseEvent<HTMLElement>) => {
      action.onClick(event.nativeEvent);
    },
    ref: mergedRef,
    children: hasContent(children) ? children : toast.actionProps?.label,
  };
  const props = mergeProps(ours, rest) as unknown as ToastRenderProps;
  const state: ToastState = { open: toast.open, limited: toast.limited };
  return renderElement<ToastRenderProps, ToastState>(render, 'button', props, state);
}

/**
 * The one thing the user can do about the message. It renders a `<button type="button">` that runs the `onClick` of
 * the toast's `actionProps` and then closes the toast. Without content it shows `actionProps.label`, and it renders
 * nothing when the toast has no action.
 *
 * To render another element or component, use `render`. An element that is not a `<button>` also needs
 * `nativeButton={false}`.
 *
 * @example
 * <Toast.Action />
 * @cckPart action
 * @param props - The Action props.
 * @returns The rendered element, or nothing.
 */
export const ToastAction: ToastPart<ToastActionProps> = Object.assign(ToastActionImpl, {
  displayName: 'Toast.Action',
});
