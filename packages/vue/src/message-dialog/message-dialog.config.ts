import { createComponentConfig } from '@cocokits/vue-core';
import { messageDialogLabels, type MessageDialogLabels } from '@cocokits/machines/message-dialog';

/**
 * The config of the message dialogs (Alert, Confirm and Prompt): the defaults that every dialog below a provider
 * takes. A call or a component wins over it, and it wins over the app-wide `messageDialog` key.
 */
export interface MessageDialogConfig {
  /**
   * Whether the header has a close button.
   *
   * @defaultValue false
   */
  readonly closable?: boolean | undefined;
  /**
   * The texts of the dialogs, one by one: `confirm`, `cancel`, `close` and `required`.
   *
   * @remarks
   * `confirm` and `cancel` are the buttons, and a call's `confirmText` and `cancelText` win. `close` is the
   * `aria-label` of the close button. `required` is the error of an empty required field.
   *
   * @defaultValue { confirm: 'OK', cancel: 'Cancel', close: 'Close', required: 'This field is required.' }
   */
  readonly labels?: Partial<MessageDialogLabels> | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The config of every message dialog, as the app-wide `messageDialog` key. */
    readonly messageDialog?: MessageDialogConfig | undefined;
  }
}

const DEFAULTS: MessageDialogConfig = { closable: false, labels: messageDialogLabels };

const messageDialog = createComponentConfig('messageDialog', DEFAULTS);

/**
 * Sets the defaults of every message dialog below the calling component. It merges over an outer call: the nearest
 * value of each key wins. Call it in `setup`.
 *
 * @remarks
 * A dialog opened from code reads the providers above its `MessageDialogProvider`, not the ones between the provider
 * and the component that calls the hook.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted dialogs).
 * @example
 * provideMessageDialogConfig({ closable: true, labels: { confirm: 'Yes' } });
 */
export const provideMessageDialogConfig = messageDialog.provideConfig;

/**
 * Resolves the config of one message dialog: its own values, the providers, the app-wide `messageDialog` key, the
 * defaults.
 *
 * @internal
 */
export const useMessageDialogConfig = messageDialog.useConfig;
