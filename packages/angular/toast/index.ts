import { CckToastAction } from './toast-action';
import { CckToastClose } from './toast-close';
import { CckToastDescription } from './toast-description';
import { CckToastIcon } from './toast-icon';
import { CckToastTitle } from './toast-title';

export { CckToast, provideCckToast } from './toast';
export { CCK_TOAST_CONFIG, CckToastConfig, provideCckToastConfig } from './toast-config';
export { CCK_TOAST_DATA, CckToastRef } from './toast-ref';
export type { CckToastDismiss, CckToastOptions, CckToastUpdateOptions } from './toast-types';
export type { ToastLabels, ToastPriority, ToastType } from '@cocokits/machines/toast';
export { CckToastAction } from './toast-action';
export { CckToastClose } from './toast-close';
export { CckToastDescription } from './toast-description';
export { CckToastIcon } from './toast-icon';
export { CckToastTitle } from './toast-title';

/**
 * The five parts you need to write your own toast content. Add it to the `imports` of the component you open with
 * `openFromComponent`, or of the component that declares the template for `openFromTemplate`.
 * @example
 * imports: [CckToastImports]
 */
export const CckToastImports = [
  CckToastIcon,
  CckToastTitle,
  CckToastDescription,
  CckToastAction,
  CckToastClose,
] as const;
