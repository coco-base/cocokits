import { ToastAction } from './toast-action';
import { ToastClose } from './toast-close';
import { ToastDescription } from './toast-description';
import { ToastIcon } from './toast-icon';
import { createToastManager, useToastManager } from './toast-manager';
import { ToastProvider } from './toast-provider';
import { ToastRoot } from './toast-root';
import { ToastTitle } from './toast-title';
import { ToastViewport } from './toast-viewport';
import type {
  ToastActionProps,
  ToastCloseProps,
  ToastDescriptionProps,
  ToastIconProps,
  ToastManager,
  ToastPart,
  ToastProviderProps,
  ToastRootProps,
  ToastTitleProps,
  ToastViewportProps,
  UseToastManagerResult,
} from './toast.types';

/** The shape of the {@link Toast} namespace. */
interface ToastNamespace {
  readonly Provider: ToastPart<ToastProviderProps>;
  readonly Viewport: ToastPart<ToastViewportProps>;
  readonly Root: ToastPart<ToastRootProps>;
  readonly Icon: ToastPart<ToastIconProps>;
  readonly Title: ToastPart<ToastTitleProps>;
  readonly Description: ToastPart<ToastDescriptionProps>;
  readonly Action: ToastPart<ToastActionProps>;
  readonly Close: ToastPart<ToastCloseProps>;
  readonly useToastManager: () => UseToastManagerResult;
  readonly createToastManager: () => ToastManager;
}

/**
 * The Toast parts as a namespace: `Toast.Provider`, `Toast.Viewport`, `Toast.Root`, `Toast.Icon`, `Toast.Title`,
 * `Toast.Description`, `Toast.Action` and `Toast.Close`, with `Toast.useToastManager()` and
 * `Toast.createToastManager()`. A short message that appears over the page, is read to screen reader users and goes
 * away after a time.
 */
export const Toast: ToastNamespace = {
  Provider: ToastProvider,
  Viewport: ToastViewport,
  Root: ToastRoot,
  Icon: ToastIcon,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
  useToastManager,
  createToastManager,
};
