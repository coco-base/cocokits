import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import { toastDefaultHotkey, toastDefaults, toastLabels, type ToastLabels } from '@cocokits/machines/toast';

/**
 * The defaults of every toast of a `CckToast` service. The look, such as where the viewport sits, belongs to the theme.
 *
 * The values of a new `CckToastConfig` are the built-in defaults. `CckToast` merges the Toast config of the providers
 * (`provideCckToastConfig()`, `CCK_TOAST_CONFIG` or the `toast` key of `provideCckConfig()`) over them. A key you leave
 * out, or set to `undefined`, takes the value of the providers above or the built-in default. The `duration` of one
 * toast, set in its `open` call, wins over the config.
 *
 * @example
 * providers: [provideCckToastConfig({ duration: 8000, limit: 5 })]
 */
export class CckToastConfig {
  /**
   * How long a toast stays, in milliseconds. `0` keeps it until it is closed. A toast can set its own.
   * @remarks A number below 0 works like `0`.
   */
  duration?: number | undefined = toastDefaults.duration;

  /** How many toasts are shown at once. The oldest ones over the limit are hidden and show again when a newer one goes. */
  limit?: number | undefined = toastDefaults.limit;

  /**
   * The keys that move focus to the viewport while a toast is open. Every entry must hold at once: a `KeyboardEvent.code`
   * such as `'F8'`, or the name of a modifier (`'altKey'`, `'ctrlKey'`, `'metaKey'`, `'shiftKey'`). `[]` turns the hotkey off.
   */
  hotkey?: readonly string[] | undefined = toastDefaultHotkey;

  /**
   * The built-in texts: `close` names the close button, and `viewport` names the viewport.
   *
   * @remarks `viewport` is a function that gets the hotkey, such as `F8`. A text you leave out keeps its default.
   */
  labels?: Partial<ToastLabels> | undefined = toastLabels;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The defaults of every toast, app-wide. */
    toast?: CckToastConfig | undefined;
  }
}

/**
 * The defaults of the toasts of a `CckToast` service. The config of each call is merged over it.
 *
 * @remarks A raw `useValue` is the whole config of this level; use `provideCckToastConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TOAST_CONFIG, useValue: { limit: 5 } }]
 */
export const CCK_TOAST_CONFIG: InjectionToken<CckToastConfig | Signal<CckToastConfig>> = new InjectionToken<
  CckToastConfig | Signal<CckToastConfig>
>('CCK_TOAST_CONFIG');

/**
 * Gives the defaults to the toasts of the `CckToast` service of this injector. It merges key by key over the config of
 * a provider above. Provide it where `CckToast` is provided: in the app config for the root service, or next to
 * `CckToast` in the `providers` of a component.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider.
 * @example
 * providers: [provideCckToastConfig({ duration: 8000 })]
 */
export function provideCckToastConfig(config: CckToastConfig | Signal<CckToastConfig>): Provider {
  return provideComponentConfig(CCK_TOAST_CONFIG, config);
}
