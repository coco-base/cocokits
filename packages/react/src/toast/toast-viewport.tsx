'use client';

import { useRef, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { getToastProps, toastAnatomy, toastLabels, type ToastLabels, type ToastObject } from '@cocokits/machines/toast';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutEmptyName } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useToastConfig } from './toast-config';
import { ToastLabelsContext, useToastContext, useToastList } from './toast-context';
import { ToastRoot } from './toast-root';
import { ToastAction } from './toast-action';
import { ToastClose } from './toast-close';
import { ToastDescription } from './toast-description';
import { ToastIcon } from './toast-icon';
import { ToastTitle } from './toast-title';
import { useToastPartRef } from './use-toast-part-ref';
import type { ToastPart, ToastRenderProps, ToastViewportProps, ToastViewportState } from './toast.types';

/** The viewport props do not depend on a toast; the machine takes one for the parts that do. */
const NO_TOAST: ToastObject = { id: '', open: true, limited: false };

function ToastViewportImpl({
  hotkey: hotkeyProp,
  labels: labelsProp,
  render,
  children,
  ref,
  ...rest
}: ToastViewportProps): ReactElement | null {
  const { store, layerElement, connect } = useToastContext('Toast.Viewport');
  const { hotkey, labels: configLabels } = useToastConfig({ hotkey: hotkeyProp, labels: labelsProp });
  const labels: ToastLabels = { ...toastLabels, ...configLabels };
  const toasts = useToastList(store);
  const themeAttrs = useThemeAttrs(toastAnatomy).viewport;
  const element = useRef<HTMLElement | null>(null);
  const mergedRef = useToastPartRef(ref, render, element);
  const getHotkey = useRef(hotkey);
  useIsomorphicLayoutEffect(() => {
    getHotkey.current = hotkey;
  });

  // The pointer, the focus and the hotkey start once the viewport is in the layer.
  useIsomorphicLayoutEffect(() => {
    if (!layerElement || !element.current) return undefined;
    return connect(element.current, () => getHotkey.current);
  }, [layerElement, connect]);

  if (!layerElement) return null;
  const { viewport } = getToastProps({ toast: NO_TOAST, hotkey, labels }, () => undefined);
  const ours = {
    ...themeAttrs,
    ...toReactProps(viewport),
    ref: mergedRef,
    children: hasContent(children)
      ? children
      : toasts.map((toast) => (
          <ToastRoot key={toast.id} toast={toast}>
            <ToastIcon />
            <ToastTitle />
            <ToastDescription />
            <ToastAction />
            <ToastClose />
          </ToastRoot>
        )),
  };
  const props = mergeProps(ours, withoutEmptyName(rest)) as unknown as ToastRenderProps;
  const state: ToastViewportState = { count: toasts.filter((toast) => toast.open).length };
  return createPortal(
    <ToastLabelsContext.Provider value={labels}>
      {renderElement<ToastRenderProps, ToastViewportState>(render, 'div', props, state)}
    </ToastLabelsContext.Provider>,
    layerElement,
  );
}

/**
 * The `region` landmark that holds the toasts. It renders a `<div role="region">` in the toast layer, in the top
 * layer, not next to the Provider. Without content it draws every toast with an icon, a title, a description, an action
 * and a close button.
 *
 * @remarks
 * With content you write the `Toast.Root` of each toast. Pressing the hotkey (F8 by default) while a toast is open
 * moves focus here and stops the timers. Hovering it or focusing inside it stops them too. A toast never takes
 * focus when it appears. Two live regions of the layer read it to screen reader users. The viewport renders nothing
 * on the server and in the first client render.
 *
 * @example
 * <Toast.Viewport hotkey={['altKey', 'KeyT']} />
 * @cckPart viewport
 * @cckSemantic none
 * @cckParity Not available in every framework.
 * @param props - The Viewport props.
 * @returns The portal, or nothing before the Provider mounted.
 */
export const ToastViewport: ToastPart<ToastViewportProps> = Object.assign(ToastViewportImpl, {
  displayName: 'Toast.Viewport',
});
