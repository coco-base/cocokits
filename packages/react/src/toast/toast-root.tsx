'use client';

import { useCallback, useMemo, useState, type KeyboardEvent, type ReactElement } from 'react';
import { getToastProps, toastAnatomy, type ToastEvent } from '@cocokits/machines/toast';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { ToastAction } from './toast-action';
import { ToastClose } from './toast-close';
import { ToastRootContext, useToastContext, type ToastRootContextValue } from './toast-context';
import { ToastDescription } from './toast-description';
import { ToastTitle } from './toast-title';
import { useToastPartRef } from './use-toast-part-ref';
import type { ToastPart, ToastRenderProps, ToastRootProps, ToastState } from './toast.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['data-state', 'data-limited', 'role', 'aria-modal'];

function ToastRootImpl({ toast, render, children, ref, ...rest }: ToastRootProps): ReactElement {
  const { store, register } = useToastContext('Toast.Root');
  const [titles, setTitles] = useState(0);
  const [descriptions, setDescriptions] = useState(0);
  const themeAttrs = useThemeAttrs(toastAnatomy).root;
  const { id } = toast;
  const send = useCallback(
    (event: ToastEvent) => {
      store.send(id, event);
    },
    [store, id],
  );
  const countTitle = useCallback((delta: 1 | -1) => {
    setTitles((count) => count + delta);
  }, []);
  const countDescription = useCallback((delta: 1 | -1) => {
    setDescriptions((count) => count + delta);
  }, []);
  const registerRef = useCallback(
    (element: HTMLElement | null) => {
      register(id, element);
    },
    [register, id],
  );
  const mergedRef = useToastPartRef(ref, render, registerRef);

  const { root } = getToastProps({ toast, hasTitle: titles > 0, hasDescription: descriptions > 0 }, send);
  const { onKeyDown, ...machineProps } = root;
  const ours = {
    ...themeAttrs,
    ...toReactProps(machineProps),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      onKeyDown(event.nativeEvent);
    },
    ref: mergedRef,
    children: hasContent(children) ? (
      children
    ) : (
      <>
        <ToastTitle />
        <ToastDescription />
        <ToastAction />
        <ToastClose />
      </>
    ),
  };
  const withoutOwned = Object.fromEntries(Object.entries(rest).filter(([name]) => !RESERVED.includes(name)));
  const props = mergeProps(ours, withoutOwned) as unknown as ToastRenderProps;
  const state: ToastState = { open: toast.open, limited: toast.limited };
  const context = useMemo<ToastRootContextValue>(
    () => ({ toast, send, countTitle, countDescription }),
    [toast, send, countTitle, countDescription],
  );
  return (
    <ToastRootContext.Provider value={context}>
      {renderElement<ToastRenderProps, ToastState>(render, 'div', props, state)}
    </ToastRootContext.Provider>
  );
}

/**
 * One toast: a non-modal `<div role="dialog">` that never takes focus when it appears. Without content it draws an
 * icon, a title, a description, an action and a close button.
 *
 * @remarks
 * It is named by its Title, or by its Description when it has no Title. Over the limit it is hidden and inert.
 * Escape on it closes that toast only; a dialog around it stays open.
 *
 * @example
 * <Toast.Provider>
 *   <Toast.Viewport>
 *     {toasts.map((toast) => (
 *       <Toast.Root key={toast.id} toast={toast}>
 *         <Toast.Icon />
 *         <Toast.Title />
 *         <Toast.Description />
 *         <Toast.Action />
 *         <Toast.Close />
 *       </Toast.Root>
 *     ))}
 *   </Toast.Viewport>
 * </Toast.Provider>
 * @cckPart root
 * @cckSemantic none
 * @cckParity Not available in every framework.
 * @param props - The Root props.
 * @returns The rendered element.
 */
export const ToastRoot: ToastPart<ToastRootProps> = Object.assign(ToastRootImpl, {
  displayName: 'Toast.Root',
});
