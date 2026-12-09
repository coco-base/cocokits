'use client';

import { useMemo } from 'react';
import { createToastManager as createManager } from '@cocokits/machines/toast';
import { useToastContext, useToastList } from './toast-context';
import type { ToastManager, UseToastManagerResult } from './toast.types';

/**
 * Makes a manager for code outside components: it opens, changes and closes toasts of the Provider it is given to
 * with `toastManager`. Calls made before that Provider mounted are kept and run in order when it mounts.
 *
 * @example
 * const toastManager = Toast.createToastManager();
 * toastManager.add({ description: 'Saved' });
 * // <Toast.Provider toastManager={toastManager}>...</Toast.Provider>
 * @returns The manager.
 */
export function createToastManager(): ToastManager {
  return createManager();
}

/**
 * Reads the toasts of the nearest `Toast.Provider` and the calls that open, change and close them. The list changes
 * when a toast does; `add`, `update` and `close` keep their identity.
 *
 * @example
 * function SaveButton() {
 *   const toastManager = Toast.useToastManager();
 *   return <button onClick={() => toastManager.add({ description: 'Saved' })}>Save</button>;
 * }
 * @returns The toasts, newest first, and `add`, `update` and `close`.
 * @throws When there is no `Toast.Provider` above.
 */
export function useToastManager(): UseToastManagerResult {
  const { store } = useToastContext('useToastManager');
  const toasts = useToastList(store);
  return useMemo(
    () => ({
      toasts,
      add: (options) => store.add(options),
      update: (id, options) => {
        store.update(id, options);
      },
      close: (id) => {
        store.close(id);
      },
    }),
    [toasts, store],
  );
}
