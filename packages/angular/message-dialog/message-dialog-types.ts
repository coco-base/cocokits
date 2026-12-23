import type { Signal, TemplateRef } from '@angular/core';
import type { CckDialogConfig } from '@cocokits/angular/dialog';
import type { MessageDialogField, MessageDialogOptions, MessageDialogType } from '@cocokits/machines/message-dialog';

/** The members of `CckDialogConfig` a call of the service takes besides the message fields. */
type CallMembers = Pick<
  CckDialogConfig,
  'id' | 'viewContainerRef' | 'injector' | 'direction' | 'autoFocus' | 'restoreFocus' | 'closeOnNavigation'
>;

/**
 * The options of `CckMessageDialog.alert`: the texts, the icon and the close button, plus the members of
 * `CckDialogConfig` that a call from a service needs.
 */
export type CckAlertDialogOptions = Omit<MessageDialogOptions, 'cancelText' | 'description'> &
  CallMembers & {
    /** The message. It describes the dialog. */
    readonly description: string;
  };

/** The options of `CckMessageDialog.confirm`. */
export type CckConfirmDialogOptions = Omit<MessageDialogOptions, 'description'> &
  CallMembers & {
    /** The question. It describes the dialog. */
    readonly description: string;
  };

/**
 * The options of `CckMessageDialog.prompt`. The `field` picks the control and the type of the answer.
 *
 * @typeParam F - The field; the answer type follows its `type`, `multiple` and `options`.
 */
export type CckPromptDialogOptions<F extends MessageDialogField<unknown> = MessageDialogField<unknown>> = Omit<
  MessageDialogOptions,
  'description'
> &
  CallMembers & {
    /** What the dialog says. When set, it describes the dialog. */
    readonly description?: string;
    /** The one field of the dialog. */
    readonly field: F;
  };

/** The texts, the icon, the close button and the field a dialog shows. @internal */
export interface MessageDialogMessage {
  readonly options: MessageDialogOptions;
  readonly field?: MessageDialogField<unknown> | undefined;
}

/** What the service gives the view of a dialog through `CCK_DIALOG_DATA`. @internal */
export interface MessageDialogViewData extends MessageDialogMessage {
  readonly type: MessageDialogType;
  /** The current message of a template dialog, which wins over `options` and `field` while the dialog is open. */
  readonly live?: Signal<MessageDialogMessage> | undefined;
  /** The own content of a template dialog. */
  readonly content?: TemplateRef<unknown> | undefined;
}
