import type { MessageDialogLabels } from '@cocokits/machines/message-dialog';

/**
 * The config of the message dialogs (Alert, Confirm and Prompt): the defaults that every dialog below a provider
 * takes. A call or a component wins over it.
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

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every message dialog, as the app-wide `messageDialog` key. */
    readonly messageDialog?: MessageDialogConfig | undefined;
  }
}
