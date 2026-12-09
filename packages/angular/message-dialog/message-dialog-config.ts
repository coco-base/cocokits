import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { MessageDialogLabels } from '@cocokits/machines/message-dialog';

/**
 * The configuration of every message dialog (Alert, Confirm and Prompt) below the provider. Give it with
 * `provideCckMessageDialogConfig()`, `CCK_MESSAGE_DIALOG_CONFIG` or the `messageDialog` key of `provideCckConfig()`.
 *
 * @remarks The `closable`, `confirmText` and `cancelText` of a call or a template dialog win over it. Then come the nearest
 * provider, the app-wide key and the built-in default.
 *
 * The dialog reads it where it is rendered. That is the injector of the call, else the injector of its
 * `viewContainerRef`, else the injector of the `CckMessageDialog` instance.
 */
export interface CckMessageDialogConfig {
  /**
   * Whether the header has a close button.
   * @defaultValue false
   */
  closable?: boolean | undefined;
  /** The texts of the dialogs. A text you leave out keeps its built-in default. */
  labels?: Partial<MessageDialogLabels> | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every message dialog, app-wide. */
    messageDialog?: CckMessageDialogConfig | undefined;
  }
}

/**
 * The configuration of every message dialog below the provider. A raw `useValue` is the whole config of this level;
 * use `provideCckMessageDialogConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_MESSAGE_DIALOG_CONFIG, useValue: { labels: { confirm: 'Yes' } } }]
 */
export const CCK_MESSAGE_DIALOG_CONFIG: InjectionToken<CckMessageDialogConfig | Signal<CckMessageDialogConfig>> =
  new InjectionToken<CckMessageDialogConfig | Signal<CckMessageDialogConfig>>('CCK_MESSAGE_DIALOG_CONFIG');

/**
 * Gives the configuration to every message dialog below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckMessageDialogConfig({ closable: true, labels: { confirm: 'Yes', cancel: 'No' } })]
 */
export function provideCckMessageDialogConfig(
  config: CckMessageDialogConfig | Signal<CckMessageDialogConfig>,
): Provider {
  return provideComponentConfig(CCK_MESSAGE_DIALOG_CONFIG, config);
}
