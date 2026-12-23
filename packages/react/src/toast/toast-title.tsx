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
import type { ToastPart, ToastRenderProps, ToastState, ToastTitleProps } from './toast.types';

function ToastTitleImpl({ render, children, ref, ...rest }: ToastTitleProps): ReactElement | null {
  const { toast, countTitle } = useToastRootContext('Toast.Title');
  const themeAttrs = useThemeAttrs(toastAnatomy).title;
  const mergedRef = useToastPartRef(ref, render);
  const own = toast.title ?? '';
  const shown = hasContent(children) || own !== '';

  // The root is labelled by the Title while it is mounted.
  useIsomorphicLayoutEffect(() => {
    if (!shown) return undefined;
    countTitle(1);
    return () => {
      countTitle(-1);
    };
  }, [shown, countTitle]);

  if (!shown) return null;
  const { title } = getToastProps({ toast }, () => undefined);
  const ours = {
    ...themeAttrs,
    ...toReactProps(title),
    ref: mergedRef,
    children: hasContent(children) ? children : own,
  };
  const props = mergeProps(ours, withoutReserved(rest, ['id'])) as unknown as ToastRenderProps;
  const state: ToastState = { open: toast.open, limited: toast.limited };
  return renderElement<ToastRenderProps, ToastState>(render, 'div', props, state);
}

/**
 * The short name of the message. It renders a `<div>` and names the root through `aria-labelledby`. Without content it shows the `title` of the toast, and it renders nothing when the toast has none.
 *
 * @example
 * <Toast.Title />
 * @cckPart title
 * @param props - The Title props.
 * @returns The rendered element, or nothing.
 */
export const ToastTitle: ToastPart<ToastTitleProps> = Object.assign(ToastTitleImpl, {
  displayName: 'Toast.Title',
});
