import { ToastAction } from './toast-action';
import { ToastClose } from './toast-close';
import { ToastDescription } from './toast-description';
import { createToastManager, useToastManager } from './toast-manager';
import { ToastProvider } from './toast-provider';
import { ToastRoot } from './toast-root';
import { ToastTitle } from './toast-title';
import { ToastViewport } from './toast-viewport';
import type {
  ToastActionProps,
  ToastCloseProps,
  ToastManager,
  ToastPart,
  ToastProviderProps,
  ToastRootProps,
  ToastTextProps,
  ToastViewportProps,
  UseToastManagerResult,
} from './toast.types';

/** The shape of the {@link Toast} namespace. */
interface ToastNamespace {
  readonly Provider: ToastPart<ToastProviderProps>;
  readonly Viewport: ToastPart<ToastViewportProps>;
  readonly Root: ToastPart<ToastRootProps>;
  readonly Title: ToastPart<ToastTextProps>;
  readonly Description: ToastPart<ToastTextProps>;
  readonly Action: ToastPart<ToastActionProps>;
  readonly Close: ToastPart<ToastCloseProps>;
  readonly useToastManager: () => UseToastManagerResult;
  readonly createToastManager: () => ToastManager;
}

/**
 * The Toast parts as a namespace: `Toast.Provider`, `Toast.Viewport`, `Toast.Root`, `Toast.Title`,
 * `Toast.Description`, `Toast.Action` and `Toast.Close`, with `Toast.useToastManager()` and
 * `Toast.createToastManager()`. A short message that appears over the page, is read to screen reader users and goes
 * away after a time.
 */
export const Toast: ToastNamespace = {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Root: ToastRoot,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
  useToastManager,
  createToastManager,
};
