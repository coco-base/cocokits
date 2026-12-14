import { Toast as BaseToast } from '@cocokits/react/toast';
import { ToastViewport } from './toast-viewport';

/** The cocokits {@link Toast} parts: the themed `Viewport` and the base parts. */
interface ToastNamespace {
  readonly Provider: typeof BaseToast.Provider;
  readonly Viewport: typeof ToastViewport;
  readonly Root: typeof BaseToast.Root;
  readonly Icon: typeof BaseToast.Icon;
  readonly Title: typeof BaseToast.Title;
  readonly Description: typeof BaseToast.Description;
  readonly Action: typeof BaseToast.Action;
  readonly Close: typeof BaseToast.Close;
  readonly useToastManager: typeof BaseToast.useToastManager;
  readonly createToastManager: typeof BaseToast.createToastManager;
}

/**
 * The cocokits Toast as a namespace: the themed `Toast.Viewport` (it takes `placement`) and the base `Toast.Provider`,
 * `Toast.Root`, `Toast.Icon`, `Toast.Title`, `Toast.Description`, `Toast.Action`, `Toast.Close`, `Toast.useToastManager()` and
 * `Toast.createToastManager()`, which the theme styles.
 */
export const Toast: ToastNamespace = {
  Provider: BaseToast.Provider,
  Viewport: ToastViewport,
  Root: BaseToast.Root,
  Icon: BaseToast.Icon,
  Title: BaseToast.Title,
  Description: BaseToast.Description,
  Action: BaseToast.Action,
  Close: BaseToast.Close,
  useToastManager: BaseToast.useToastManager,
  createToastManager: BaseToast.createToastManager,
};
