import { createComponentConfig } from '@cocokits/vue-core';
import { toastDefaultHotkey, toastDefaults, toastLabels, type ToastLabels } from '@cocokits/machines/toast';

/**
 * The defaults of every toast below the provider. A prop of the `ToastProvider` or the `ToastViewport` wins over it,
 * and it wins over the app-wide `toast` key. The look, such as where the viewport sits, belongs to the theme.
 */
export interface ToastConfig {
  /**
   * How long a toast stays, in milliseconds, when it sets no `duration` of its own. `0` keeps it until it is closed. A
   * number below 0 works like `0`.
   *
   * @defaultValue 5000
   */
  readonly duration?: number | undefined;
  /**
   * How many toasts are shown at once. The oldest ones over the limit are hidden and show again when a newer one goes.
   *
   * @defaultValue 3
   */
  readonly limit?: number | undefined;
  /**
   * The keys that move focus to the viewport while a toast is open. Every entry must hold at once: a
   * `KeyboardEvent.code` such as `'F8'`, or the name of a modifier (`'altKey'`, `'ctrlKey'`, `'metaKey'`,
   * `'shiftKey'`). `[]` turns the hotkey off.
   *
   * @defaultValue ['F8']
   */
  readonly hotkey?: readonly string[] | undefined;
  /**
   * The built-in texts. `close` is the name of the close button. `viewport` is a function that gets the hotkey, such
   * as `F8`, and returns the name of the viewport.
   *
   * A text you leave out keeps its default.
   *
   * @defaultValue \{ close: 'Close', viewport: (hotkey) =\> 'Notifications (' + hotkey + ')' \}
   */
  readonly labels?: Partial<ToastLabels> | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Toast. */
    readonly toast?: ToastConfig | undefined;
  }
}

const DEFAULTS: ToastConfig = { ...toastDefaults, hotkey: toastDefaultHotkey, labels: toastLabels };

const toast = createComponentConfig('toast', DEFAULTS);

/**
 * Sets the defaults of every toast below the calling component. It merges over an outer call: the nearest value of
 * each key wins; `labels` merge one text at a time. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted toasts).
 * @example
 * provideToastConfig({ duration: 8000, limit: 5 });
 */
export const provideToastConfig = toast.provideConfig;

/**
 * Resolves the config of one Provider or Viewport: its own values, the providers, the app-wide `toast` key, the
 * defaults.
 *
 * @internal
 */
export const useToastConfig = toast.useConfig;
