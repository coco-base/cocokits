import { createToastStore, type ToastLayer, type ToastStore } from '@cocokits/machines/toast';

/** One toast stack: the store and the two things it reads from the DOM at call time. */
export interface ToastStack {
  /** The store. */
  readonly store: ToastStore;
  /** Remembers the root element of a toast, or forgets it with `null`. */
  register(id: string, element: HTMLElement | null): void;
  /** Sets the layer the store announces through, or `null` when there is none. */
  setLayer(layer: ToastLayer | null): void;
}

/**
 * Makes the store of a Provider with its element registry and its layer slot.
 *
 * @param options - The first `duration` and `limit`.
 * @param options.duration - The default duration of a toast.
 * @param options.limit - How many toasts are shown.
 * @returns The stack.
 */
export function createToastStack(options: { readonly duration: number; readonly limit: number }): ToastStack {
  const elements = new Map<string, HTMLElement>();
  let layer: ToastLayer | null = null;
  return {
    store: createToastStore({
      ...options,
      getElement: (id) => elements.get(id) ?? null,
      getLayer: () => layer,
    }),
    register(id, element) {
      if (element) elements.set(id, element);
      else elements.delete(id);
    },
    setLayer(next) {
      layer = next;
    },
  };
}
