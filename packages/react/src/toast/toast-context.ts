'use client';

import { createContext, useCallback, useContext, useSyncExternalStore, type Context } from 'react';
import type { ToastEvent, ToastLabels, ToastObject, ToastStore } from '@cocokits/machines/toast';

/** What the Provider gives the Viewport, the Roots and the hook. */
export interface ToastContextValue {
  /** The store of this stack. */
  readonly store: ToastStore;
  /** The element of the layer that holds the viewport; `null` on the server and before the Provider mounted. */
  readonly layerElement: HTMLElement | null;
  /** Remembers the root element of a toast, or forgets it with `null`. The store reads it for the exit animation and the focus rule. */
  readonly register: (id: string, element: HTMLElement | null) => void;
  /** Lets the Viewport give the store its element, the hotkey and the config. */
  readonly connect: (viewport: HTMLElement, getHotkey: () => readonly string[]) => () => void;
}

/** @internal */
export const ToastContext: Context<ToastContextValue | null> = createContext<ToastContextValue | null>(null);

/**
 * Reads the Provider.
 *
 * @param name - The part or hook that needs it, for the error.
 * @returns The value.
 * @throws When there is no `Toast.Provider` above.
 */
export function useToastContext(name: string): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error(`CocoKits: ${name} must be used inside a <Toast.Provider>.`);
  return context;
}

/** The texts the Viewport resolved (its prop, then the config levels), for the Close buttons below it. */
export const ToastLabelsContext: Context<ToastLabels | null> = createContext<ToastLabels | null>(null);

/** What a Root gives its parts. */
export interface ToastRootContextValue {
  /** The toast of the Root. */
  readonly toast: ToastObject;
  /** Sends an event of a part to the store. */
  readonly send: (event: ToastEvent) => void;
  /** Counts a mounted Title, so the root is labelled by it. */
  readonly countTitle: (delta: 1 | -1) => void;
  /** Counts a mounted Description. */
  readonly countDescription: (delta: 1 | -1) => void;
}

/** @internal */
export const ToastRootContext: Context<ToastRootContextValue | null> = createContext<ToastRootContextValue | null>(
  null,
);

/**
 * Reads the Root of a part.
 *
 * @param name - The part that needs it, for the error.
 * @returns The value.
 * @throws When there is no `Toast.Root` above.
 */
export function useToastRootContext(name: string): ToastRootContextValue {
  const context = useContext(ToastRootContext);
  if (!context) throw new Error(`CocoKits: ${name} must be used inside a <Toast.Root>.`);
  return context;
}

const NO_TOASTS: readonly ToastObject[] = [];
const noToasts = (): readonly ToastObject[] => NO_TOASTS;

/**
 * Reads the list of a store and re-renders when it changes. The server list is empty.
 *
 * @param store - The store of the Provider.
 * @returns The toasts, newest first.
 */
export function useToastList(store: ToastStore): readonly ToastObject[] {
  const subscribe = useCallback((listener: () => void) => store.subscribe(listener), [store]);
  const getSnapshot = useCallback(() => store.list(), [store]);
  return useSyncExternalStore(subscribe, getSnapshot, noToasts);
}
