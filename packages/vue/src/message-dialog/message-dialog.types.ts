import type { Component } from 'vue';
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
interface MessageDialogFormProps {
  /**
   * Whether the dialog is open. Bind it with `v-model:open`. If you bind `open` without updating it after
   * `update:open`, the change still shows.
   *
   * @defaultValue false
   * @cckSemantic message-dialog.open
   */
  readonly open?: boolean | undefined;
  /**
   * The start open state of a dialog that you do not bind with `v-model:open`.
   *
   * @defaultValue false
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultOpen?: boolean | undefined;
}

/** What the template form of a dialog emits besides the answer. */
interface MessageDialogFormEmits {
  /**
   * Emits the new open state for `v-model:open` when the dialog closes itself: a button, Escape, the close button or
   * a navigation. It does not emit when you set `open` yourself.
   *
   * @cckSemantic message-dialog.openChange
   * @cckParity The `update:open` event is the only change event of the state; it carries no reason.
   */
  'update:open': [open: boolean];
}

/**
 * Props of the {@link AlertDialog}: the options of `alert` and the open state. The answer is nothing.
 *
 * @example
 * <AlertDialog v-model:open="open" title="Session expired" description="Sign in again to continue." />
 *
 * @cckPart alertDialog
 */
export interface AlertDialogProps extends AlertDialogOptions, MessageDialogFormProps {}

/**
 * Props of the {@link ConfirmDialog}: the options of `confirm` and the open state. The answer is `true` or `false`.
 *
 * @example
 * <ConfirmDialog v-model:open="open" title="Delete project?" description="This cannot be undone." @close="onAnswer" />
 *
 * @cckPart confirmDialog
 */
export interface ConfirmDialogProps extends ConfirmDialogOptions, MessageDialogFormProps {}

/**
 * Props of the {@link PromptDialog}: the options of `prompt` and the open state. The answer is the value of the field,
 * or `undefined` when the user canceled.
 *
 * @typeParam F - The field; its `type`, `multiple` and `options` give the type of the answer.
 * @example
 * <PromptDialog v-model:open="open" title="Rename" :field="{ type: 'input', label: 'Name', required: true }" />
 *
 * @cckPart promptDialog
 */
export interface PromptDialogProps<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends PromptDialogOptions<F>, MessageDialogFormProps {}

/** The events of the {@link AlertDialog}. */
export interface AlertDialogEmits extends MessageDialogFormEmits {
  /**
   * Emits once per open period, after the dialog has closed and the focus is back. It carries nothing. When `open` is
   * set to `false` from outside, it emits the same.
   *
   * @example
   * <AlertDialog v-model:open="open" title="Session expired" description="Sign in again." @close="signIn()" />
   * @cckSemantic message-dialog.closed
   * @cckParity The result of this component; it is not a state change.
   */
  close: [];
}

/** The events of the {@link ConfirmDialog}. */
export interface ConfirmDialogEmits extends MessageDialogFormEmits {
  /**
   * Emits once per open period, after the dialog has closed and the focus is back. The result is `true` for
   * Confirm, and `false` for Cancel, the close button, Escape and a close without an answer. Setting `open` to
   * `false` from outside gives `false`.
   *
   * @example
   * <ConfirmDialog v-model:open="open" title="Delete?" description="Sure?" @close="(sure) => sure && remove()" />
   * @cckSemantic message-dialog.closed
   * @cckParity The result of this component; it is not a state change.
   */
  close: [result: boolean];
}

/**
 * The events of the {@link PromptDialog}.
 *
 * @typeParam F - The field; its `type`, `multiple` and `options` give the type of the answer.
 */
export interface PromptDialogEmits<
  F extends MessageDialogField<unknown> = MessageDialogField<unknown>,
> extends MessageDialogFormEmits {
  /**
   * Emits once per open period, after the dialog has closed and the focus is back. The result is the value of the
   * field, or `undefined` when the user canceled. Setting `open` to `false` from outside gives `undefined`.
   *
   * For a Select, Autocomplete or radio field, `null` means that the user chose nothing.
   *
   * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
   * `multiple` the text is one item of the list.
   *
   * @example
   * <PromptDialog v-model:open="open" title="Rename" :field="field" @close="(name) => name !== undefined && rename(name)" />
   * @cckSemantic message-dialog.closed
   * @cckParity The result of this component; it is not a state change.
   */
  close: [result: MessageDialogFieldValue<F> | undefined];
}

/**
 * Props of the {@link MessageDialogProvider}. It has no props: it renders its default slot.
 *
 * @cckPart provider
 * @cckSemantic none
 * @cckParity The provider is placed once in the app; it has no counterpart in a framework that injects a service.
 */
export type MessageDialogProviderProps = object;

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
 * A component that renders its default slot: the context of one call. A theme layer gives the dialog of one call its
 * theme options with it. @internal
 */
export type MessageDialogScope = Component;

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
