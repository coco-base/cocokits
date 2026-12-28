'use client';

import { useContext, type MouseEvent, type ReactElement } from 'react';
import { getToastProps, toastAnatomy, toastLabels } from '@cocokits/machines/toast';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { nonNativeButtonProps, useElementKind } from '../internal/button-kind';
import { mergeProps, withoutEmptyName } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useToastConfig } from './toast-config';
import { ToastLabelsContext, useToastRootContext } from './toast-context';
import { useToastPartRef } from './use-toast-part-ref';
import type { ToastCloseProps, ToastPart, ToastRenderProps, ToastState } from './toast.types';

function ToastCloseImpl({ render, nativeButton = true, children, ref, ...rest }: ToastCloseProps): ReactElement {
  const { toast, send } = useToastRootContext('Toast.Close');
  const themeAttrs = useThemeAttrs(toastAnatomy).close;
  const mergedRef = useElementKind('Toast.Close', nativeButton, useToastPartRef(ref, render));
  const viewportLabels = useContext(ToastLabelsContext);
  const { labels: configLabels } = useToastConfig();
  const labels = viewportLabels ?? { ...toastLabels, ...configLabels };
  const iconName = usePartIcon(toastAnatomy, 'close', children);
  const { close } = getToastProps({ toast, labels }, send);
  const own = withoutEmptyName(rest);
  const named = own['aria-label'] !== undefined || own['aria-labelledby'] !== undefined;
  const { 'aria-label': ariaLabel, type, ...machineProps } = close;
  const ours = {
    ...themeAttrs,
    ...toReactProps({ ...machineProps, ...(nativeButton ? { type } : {}) }),
    ...(nativeButton ? {} : nonNativeButtonProps()),
    ...(named ? {} : { 'aria-label': ariaLabel }),
    onClick: (event: MouseEvent<HTMLElement>) => {
      close.onClick(event.nativeEvent);
    },
    ref: mergedRef,
    children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
  };
  const props = mergeProps(ours, own) as unknown as ToastRenderProps;
  const state: ToastState = { open: toast.open, limited: toast.limited };
  return renderElement<ToastRenderProps, ToastState>(render, 'button', props, state);
}

/**
 * Closes the toast. It renders a `<button type="button">` named by `labels.close`, unless you name it with
 * `aria-label` or `aria-labelledby`. Without content it shows the `close` icon.
 *
 * To render another element or component, use `render`. An element that is not a `<button>` also needs
 * `nativeButton={false}`.
 *
 * @example
 * <Toast.Close />
 * @cckPart close
 * @param props - The Close props.
 * @returns The rendered element.
 */
export const ToastClose: ToastPart<ToastCloseProps> = Object.assign(ToastCloseImpl, {
  displayName: 'Toast.Close',
});
