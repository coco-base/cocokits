import { inject, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue';
import type { ToastLabels, ToastLayer, ToastObject, ToastParts, ToastStore } from '@cocokits/machines/toast';

/** What a ToastProvider gives the parts below it. */
export interface ToastContextValue {
  /** The store of the stack. */
  readonly store: ToastStore;
  /** The toasts, newest first. */
  readonly toasts: ShallowRef<readonly ToastObject[]>;
  /** The toast layer; `null` on the server and until the Provider mounted. */
  readonly layer: ShallowRef<ToastLayer | null>;
  /** The root elements of the rendered toasts, by id. */
  readonly elements: Map<string, HTMLElement>;
}

/** What a ToastViewport gives the toasts in it. */
export interface ToastViewportContextValue {
  /** The resolved texts. */
  readonly labels: ComputedRef<ToastLabels>;
  /** The resolved hotkey. */
  readonly hotkey: ComputedRef<readonly string[]>;
}

/** What a ToastRoot gives its parts. */
export interface ToastRootContextValue {
  /** The toast of the root. */
  readonly toast: ComputedRef<ToastObject>;
  /** The props of every part of this toast. */
  readonly parts: ComputedRef<ToastParts>;
  /** How many Titles are rendered; the root is labelled by one. */
  readonly titles: ShallowRef<number>;
  /** How many Descriptions are rendered. */
  readonly descriptions: ShallowRef<number>;
}

/** Injection keys of the toast contexts. Not exported from any entry point. */
export const TOAST_KEY: InjectionKey<ToastContextValue> = Symbol('cck-toast');
export const TOAST_VIEWPORT_KEY: InjectionKey<ToastViewportContextValue> = Symbol('cck-toast-viewport');
export const TOAST_ROOT_KEY: InjectionKey<ToastRootContextValue> = Symbol('cck-toast-root');

function required<T>(key: InjectionKey<T>, part: string, within: string): T {
  const context = inject(key, undefined);
  if (!context) throw new Error(`CocoKits: ${part} must be used inside <${within}>.`);
  return context;
}

/**
 * The context of the nearest ToastProvider.
 *
 * @param part - The calling part written as `<ToastTitle>`, or the hook written as `useToastManager()`, for the error.
 * @returns The context.
 * @throws When used outside a ToastProvider.
 */
export const useToastContext = (part: string): ToastContextValue => required(TOAST_KEY, part, 'ToastProvider');

/**
 * The context of the nearest ToastViewport.
 *
 * @param part - The calling part written as `<ToastTitle>`, for the error.
 * @returns The context.
 * @throws When used outside a ToastViewport.
 */
export const useViewportContext = (part: string): ToastViewportContextValue =>
  required(TOAST_VIEWPORT_KEY, part, 'ToastViewport');

/**
 * The context of the nearest ToastRoot.
 *
 * @param part - The calling part written as `<ToastTitle>`, for the error.
 * @returns The context.
 * @throws When used outside a ToastRoot.
 */
export const useRootContext = (part: string): ToastRootContextValue => required(TOAST_ROOT_KEY, part, 'ToastRoot');
