import { computed } from 'vue';
import { createToastManager as createManager, type ToastManager } from '@cocokits/machines/toast';
import { useToastContext } from './toast.context';
import type { UseToastManagerResult } from './toast.types';

/**
 * Makes a manager for code outside components, such as a store or an API client. Give it to
 * `<ToastProvider :toast-manager>`; calls made before the Provider mounted are kept and run when it mounts. On the
 * server it keeps nothing.
 *
 * @returns The manager.
 * @example
 * const toastManager = createToastManager();
 * toastManager.add({ description: 'Saved' });
 */
export function createToastManager(): ToastManager {
  return createManager();
}

/**
 * Opens, changes and closes the toasts of the nearest `ToastProvider`, and lists them. Call it in `setup` of a
 * component inside the Provider.
 *
 * @returns The manager and the toasts, newest first.
 * @throws When called outside a `ToastProvider`.
 * @example
 * const toast = useToastManager();
 * toast.add({ title: 'Saved', type: 'success' });
 */
export function useToastManager(): UseToastManagerResult {
  const { store, toasts } = useToastContext('useToastManager()');
  return {
    toasts: computed(() => toasts.value),
    add: (options) => store.add(options),
    update: (id, options) => {
      store.update(id, options);
    },
    close: (id) => {
      store.close(id);
    },
  };
}
