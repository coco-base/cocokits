import type { ComponentType, ReactNode } from 'react';
import type { MessageDialogField, MessageDialogFieldValue } from '@cocokits/machines/message-dialog';
import type { DialogAutoFocus, DialogCloseOnNavigation, DialogRestoreFocus } from '../dialog';

export type {
  MessageDialogField,
  MessageDialogFieldValue,
  MessageDialogInputType,
  MessageDialogLabels,
  MessageDialogOption,
  MessageDialogType,
  MessageDialogValidate,
} from '@cocokits/machines/message-dialog';

/** What the three dialogs share: the texts, the icon, the close button and the Dialog members for focus and navigation. */
interface MessageDialogBaseOptions {
  /**
   * The title. It names the dialog.
   *
   * @example
   * dialogs.alert({ title: 'Saved', description: 'Your changes are stored.' });
   * @cckSemantic message-dialog.title
   */
  readonly title: string;
  /**
   * The text of the confirm button. When not set, the `labels.confirm` of the config, which is `'OK'`.
   *
   * @example
   * dialogs.confirm({ title: 'Delete project?', description: name, confirmText: 'Delete' });
   * @cckSemantic message-dialog.confirmText
   */
  readonly confirmText?: string | undefined;
  /**
   * The registered name of an icon that shows in the header. When not set, the dialog has no icon.
   *
   * @example
   * dialogs.alert({ title: 'Saved', description: 'Done.', icon: 'check' });
   * @cckSemantic message-dialog.icon
   */
  readonly icon?: string | undefined;
  /**
   * Whether the header has a close button. When not set, the `closable` of the config, which is `false`.
   *
   * @example
   * dialogs.alert({ title: 'Saved', description: 'Done.', closable: true });
   * @cckSemantic message-dialog.closable
   */
  readonly closable?: boolean | undefined;
  /**
   * Which element gets the focus when the dialog opens. When not set: the confirm button of an Alert, the cancel
   * button of a Confirm and the control of the field of a Prompt.
   *
   * @example
   * dialogs.confirm({ title: 'Leave?', description: 'Unsaved changes.', autoFocus: 'dialog' });
   * @cckSemantic message-dialog.autoFocus
   * @cckParity The Dialog member of the same name.
   */
  readonly autoFocus?: DialogAutoFocus | undefined;
  /**
   * Where the focus goes when the dialog closes. When not set, the `dialog` config decides: back to the element that
   * had the focus when the dialog opened.
   *
   * @example
   * dialogs.alert({ title: 'Saved', description: 'Done.', restoreFocus: false });
   * @cckSemantic message-dialog.restoreFocus
   * @cckParity The Dialog member of the same name.
   */
  readonly restoreFocus?: DialogRestoreFocus | undefined;
  /**
   * When the dialog closes because the location changes. When not set, the `dialog` config decides, which is `true`.
   *
   * @example
   * dialogs.alert({ title: 'Saved', description: 'Done.', closeOnNavigation: false });
   * @cckSemantic message-dialog.closeOnNavigation
   * @cckParity The Dialog member of the same name.
   */
  readonly closeOnNavigation?: DialogCloseOnNavigation | undefined;
}

/** The text of the cancel button: Confirm and Prompt. */
interface MessageDialogCancelOptions {
  /**
   * The text of the cancel button. When not set, the `labels.cancel` of the config, which is `'Cancel'`.
   *
   * @example
   * dialogs.confirm({ title: 'Leave?', description: 'Unsaved changes.', cancelText: 'Stay' });
   * @cckSemantic message-dialog.cancelText
   */
  readonly cancelText?: string | undefined;
}

/** The options of `alert`: a title and the message, which describes the dialog. */
export interface AlertDialogOptions extends MessageDialogBaseOptions {
  /**
   * The message. It describes the dialog, so it is required.
   *
   * @example
   * dialogs.alert({ title: 'Session expired', description: 'Sign in again to continue.' });
   * @cckSemantic message-dialog.description
   */
  readonly description: string;
}

/** The options of `confirm`: a title and the question, which describes the dialog. */
export interface ConfirmDialogOptions extends MessageDialogBaseOptions, MessageDialogCancelOptions {
  /**
   * The question. It describes the dialog, so it is required.
   *
   * @example
   * dialogs.confirm({ title: 'Delete project?', description: 'This cannot be undone.' });
   * @cckSemantic message-dialog.description
   */
  readonly description: string;
}

/**
 * The options of `prompt`: a title, an optional message and the one `field`. The type of the field gives the result.
 *
 * @typeParam F - The field; its `type`, `multiple` and `options` give the type of the result.
 */
export interface PromptDialogOptions<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends MessageDialogBaseOptions, MessageDialogCancelOptions {
  /**
   * The message. It describes the dialog. When not set, the dialog has no description and the label of the field says
   * what to enter.
   *
   * @example
   * dialogs.prompt({ title: 'Rename', description: 'Pick a new name.', field: { type: 'input', label: 'Name' } });
   * @cckSemantic message-dialog.description
   */
  readonly description?: string | undefined;
  /**
   * The one field the user fills in.
   *
   * @example
   * dialogs.prompt({ title: 'Rename', field: { type: 'input', label: 'Name', required: true } });
   * @cckSemantic message-dialog.field
   */
  readonly field: F;
}

/** What the template form of a dialog takes besides its options. */
interface MessageDialogFormProps<R> {
  /**
   * Whether the dialog is open. Setting it makes the open state controlled. If you do not update it after
   * `onOpenChange`, the change still shows.
   *
   * @defaultValue false
   * @cckSemantic message-dialog.open
   */
  readonly open?: boolean | undefined;
  /**
   * The start open state of a dialog that you do not control with `open`.
   *
   * @defaultValue false
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Called when the dialog closes itself: a button, Escape, the close button or a navigation. It is not called when
   * you set `open` yourself.
   *
   * @cckSemantic message-dialog.openChange
   * @cckParity The change callback of this component.
   */
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  /**
   * Called once per open period, after the dialog has closed and the focus is back, with the answer. When `open` is
   * set to `false` from outside, the answer is the one of a close without an answer.
   *
   * For a Select, Autocomplete or radio field of a Prompt, `null` means that the user chose nothing.
   *
   * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
   * `multiple` the text is one item of the list.
   *
   * @example
   * <ConfirmDialog open={open} onOpenChange={setOpen} onClose={(sure) => sure && remove()} title="Delete?" description="Sure?" />
   * @cckSemantic message-dialog.closed
   * @cckParity The result of this component.
   */
  readonly onClose?: ((result: R) => void) | undefined;
  /**
   * Your own content. It shows in the body after the description. When not set, the body holds only the description.
   *
   * @example
   * <ConfirmDialog open={open} title="Delete?" description="Sure?"><p>Own content</p></ConfirmDialog>
   * @cckSemantic message-dialog.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AlertDialog}: the options of `alert` and the open state. The answer is nothing. */
export interface AlertDialogProps extends AlertDialogOptions, MessageDialogFormProps<void> {}

/** Props of the {@link ConfirmDialog}: the options of `confirm` and the open state. The answer is `true` or `false`. */
export interface ConfirmDialogProps extends ConfirmDialogOptions, MessageDialogFormProps<boolean> {
  /**
   * Called once per open period, after the dialog has closed and the focus is back. The result is `true` for Confirm.
   * It is `false` for Cancel, the close button, Escape and a close without an answer.
   *
   * @example
   * <ConfirmDialog open={open} onOpenChange={setOpen} onClose={(sure) => sure && remove()} title="Delete?" description="Sure?" />
   * @cckSemantic message-dialog.closed
   * @cckParity The result of this component.
   */
  readonly onClose?: ((result: boolean) => void) | undefined;
}

/**
 * Props of the {@link PromptDialog}: the options of `prompt` and the open state. The answer is the value of the field,
 * or `undefined` when the user canceled. For a Select, Autocomplete or radio field, `null` means that the user chose
 * nothing.
 *
 * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
 * `multiple` the text is one item of the list.
 *
 * @typeParam F - The field; its `type`, `multiple` and `options` give the type of the answer.
 */
export interface PromptDialogProps<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends PromptDialogOptions<F>, MessageDialogFormProps<MessageDialogFieldValue<F> | undefined> {}

/** Props of the {@link MessageDialogProvider}. */
export interface MessageDialogProviderProps {
  /**
   * The app below the provider. A component in it can call `useMessageDialog()`. When not set, nothing renders.
   *
   * @example
   * <MessageDialogProvider><App /></MessageDialogProvider>
   * @cckSemantic message-dialog.default
   */
  readonly children?: ReactNode | undefined;
}

/** The three functions `useMessageDialog()` gives. Each opens one dialog and answers with a Promise. */
export interface MessageDialogApi {
  /**
   * Opens an Alert: a message and one button. The Promise resolves when the dialog has closed.
   * @param options - The title, the message and the other options.
   * @returns A Promise that resolves with nothing.
   */
  alert(options: AlertDialogOptions): Promise<void>;
  /**
   * Opens a Confirm: a question with Cancel and Confirm.
   * @param options - The title, the question and the other options.
   * @returns A Promise of `true` for Confirm, and `false` for Cancel, Close, Escape and a close without an answer.
   */
  confirm(options: ConfirmDialogOptions): Promise<boolean>;
  /**
   * Opens a Prompt: one field with Cancel and Confirm.
   * @param options - The title and the field.
   * @returns A Promise of the value of the field, or `undefined` when the user canceled.
   * For a Select, Autocomplete or radio field, `null` means that the user chose nothing.
   *
   * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
   * `multiple` the text is one item of the list.
   */
  prompt<F extends MessageDialogField<unknown>>(
    options: PromptDialogOptions<F>,
  ): Promise<MessageDialogFieldValue<F> | undefined>;
}

/**
 * A component that renders its `children`: the context of one call. A theme layer gives the
 * dialog of one call its theme options with it. @internal
 */
export type MessageDialogScope = ComponentType<{ readonly children?: ReactNode }>;

/**
 * Opens one dialog by type, in an optional scope. `useMessageDialog()` is this function without a scope. For the
 * theme layers. @internal
 */
export interface MessageDialogOpener {
  (type: 'alert', options: AlertDialogOptions, scope?: MessageDialogScope): Promise<void>;
  (type: 'confirm', options: ConfirmDialogOptions, scope?: MessageDialogScope): Promise<boolean>;
  <F extends MessageDialogField<unknown>>(
    type: 'prompt',
    options: PromptDialogOptions<F>,
    scope?: MessageDialogScope,
  ): Promise<MessageDialogFieldValue<F> | undefined>;
}
