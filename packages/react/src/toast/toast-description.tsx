'use client';

import { type ReactElement } from 'react';
import { getToastProps, toastAnatomy } from '@cocokits/machines/toast';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useToastRootContext } from './toast-context';
import { useToastPartRef } from './use-toast-part-ref';
import type { ToastPart, ToastRenderProps, ToastState, ToastDescriptionProps } from './toast.types';

function ToastDescriptionImpl({ render, children, ref, ...rest }: ToastDescriptionProps): ReactElement | null {
  const { toast, countDescription } = useToastRootContext('Toast.Description');
  const themeAttrs = useThemeAttrs(toastAnatomy).description;
  const mergedRef = useToastPartRef(ref, render);
  const own = toast.description ?? '';
  const shown = hasContent(children) || own !== '';

  // The root is labelled by the Description while it is mounted.
  useIsomorphicLayoutEffect(() => {
    if (!shown) return undefined;
    countDescription(1);
    return () => {
      countDescription(-1);
    };
  }, [shown, countDescription]);

  if (!shown) return null;
  const { description } = getToastProps({ toast }, () => undefined);
  const ours = {
    ...themeAttrs,
    ...toReactProps(description),
    ref: mergedRef,
    children: hasContent(children) ? children : own,
  };
  const props = mergeProps(ours, withoutReserved(rest, ['id'])) as unknown as ToastRenderProps;
  const state: ToastState = { open: toast.open, limited: toast.limited };
  return renderElement<ToastRenderProps, ToastState>(render, 'div', props, state);
}

/**
 * The text of the message. It renders a `<div>` and names the root through `aria-labelledby` (or describes it when there is a title). Without content it shows the `description` of the toast, and it renders nothing when the toast has none.
 *
 * @example
 * <Toast.Description />
 * @cckPart description
 * @param props - The Description props.
 * @returns The rendered element, or nothing.
 */
export const ToastDescription: ToastPart<ToastDescriptionProps> = Object.assign(ToastDescriptionImpl, {
  displayName: 'Toast.Description',
});
