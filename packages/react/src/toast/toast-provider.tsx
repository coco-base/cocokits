'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { createToastLayer, type ToastManagerLink } from '@cocokits/machines/toast';
import { useDirection, useThemeConfig } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useToastConfig } from './toast-config';
import { createToastStack } from './toast-stack';
import { ToastContext, type ToastContextValue } from './toast-context';
import type { ToastPart, ToastProviderProps } from './toast.types';

function ToastProviderImpl({
  limit: limitProp,
  duration: durationProp,
  toastManager,
  children,
}: ToastProviderProps): ReactElement {
  const { duration, limit } = useToastConfig({ duration: durationProp, limit: limitProp });
  const [stack] = useState(() => createToastStack({ duration, limit }));
  const { store } = stack;
  const register = useCallback<ToastContextValue['register']>(
    (id, element) => {
      stack.register(id, element);
    },
    [stack],
  );
  const [layerElement, setLayerElement] = useState<HTMLElement | null>(null);
  const modeCollections = useThemeConfig()?.modeCollections;
  const direction = useDirection();
  const directionRef = useRef(direction);
  const applied = useRef({ duration, limit });

  useIsomorphicLayoutEffect(() => {
    directionRef.current = direction;
  });

  // The new values apply to the toasts that are open; the first render already made the store with them.
  useIsomorphicLayoutEffect(() => {
    if (applied.current.duration === duration && applied.current.limit === limit) return;
    applied.current = { duration, limit };
    store.configure({ duration, limit });
  }, [store, duration, limit]);

  // The layer and its live regions exist before the first toast.
  useIsomorphicLayoutEffect(() => {
    const layer = createToastLayer({ modeCollections, getDirection: () => directionRef.current });
    stack.setLayer(layer);
    setLayerElement(layer.element);
    return () => {
      layer.destroy();
      stack.setLayer(null);
      setLayerElement(null);
    };
  }, [modeCollections]);

  // After the layer, so the calls made before the Provider mounted find it.
  useIsomorphicLayoutEffect(() => {
    if (!toastManager) return undefined;
    const link = toastManager as Partial<ToastManagerLink>;
    if (typeof link.attach !== 'function') {
      if (isDevelopment())
        console.error('CocoKits: <Toast.Provider toastManager> needs a manager made by createToastManager().');
      return undefined;
    }
    return link.attach(store);
  }, [store, toastManager]);

  // StrictMode runs the cleanup and the setup again at once, so the store, with the toasts that were added before
  // the Provider mounted, goes only when no setup followed the cleanup.
  const unmounted = useRef(false);
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      queueMicrotask(() => {
        if (unmounted.current) store.destroy();
      });
    };
  }, [store]);

  const connect = useCallback<ToastContextValue['connect']>(
    (viewport, getHotkey) => store.connectViewport(viewport, getHotkey),
    [store],
  );
  const value = useMemo<ToastContextValue>(
    () => ({ store, layerElement, register, connect }),
    [store, layerElement, register, connect],
  );
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

/**
 * Holds the toasts of one stack and their timers. It renders no element. Put it once around the page, with a
 * `Toast.Viewport` inside.
 *
 * @remarks
 * Toasts are drawn in the top layer, in a layer that follows the modal dialog that holds focus. So a toast opened
 * over a dialog can be used. Nothing renders on the server, and toasts start after the page mounted.
 *
 * @example
 * <Toast.Provider>
 *   <App />
 *   <Toast.Viewport />
 * </Toast.Provider>
 * @cckPart provider
 * @cckSemantic none
 * @cckParity Not available in every framework.
 * @param props - The Provider props.
 * @returns The children inside the provider.
 */
export const ToastProvider: ToastPart<ToastProviderProps> = Object.assign(ToastProviderImpl, {
  displayName: 'Toast.Provider',
});
