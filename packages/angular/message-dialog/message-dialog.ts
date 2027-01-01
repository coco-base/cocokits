import { Injectable, Injector, inject, type Signal, type TemplateRef } from '@angular/core';
import { CckDialog, type CckDialogConfig, type CckDialogRef } from '@cocokits/angular/dialog';
import {
  getMessageDialogAnswer,
  type MessageDialogField,
  type MessageDialogFieldValue,
  type MessageDialogOptions,
  type MessageDialogType,
} from '@cocokits/machines/message-dialog';
import type {
  CckAlertDialogOptions,
  CckConfirmDialogOptions,
  CckPromptDialogOptions,
  MessageDialogMessage,
  MessageDialogViewData,
} from './message-dialog-types';
import { CckMessageDialogView } from './message-dialog-view';

/** What `_open` takes: the message fields, the members of `CckDialogConfig` a call needs, the field and the content. @internal */
export interface OpenMessageDialogInput {
  readonly options: MessageDialogOptions &
    Pick<
      CckDialogConfig,
      'id' | 'viewContainerRef' | 'injector' | 'direction' | 'autoFocus' | 'restoreFocus' | 'closeOnNavigation'
    >;
  readonly field?: MessageDialogField<unknown> | undefined;
  readonly content?: TemplateRef<unknown> | undefined;
  /** The current message of a template dialog. */
  readonly live?: Signal<MessageDialogMessage> | undefined;
}

/**
 * Opens an Alert, a Confirm or a Prompt dialog from code, on the shipped Dialog. Each method is one `CckDialog.open`
 * call and returns the `CckDialogRef`, so the answer comes from `afterClosed()`.
 *
 * | Dialog | `afterClosed()` emits |
 * |---|---|
 * | Alert | `undefined` |
 * | Confirm | `true` for Confirm, `false` for Cancel, Close, Escape and a close without an answer |
 * | Prompt | the value of the field for Confirm, `undefined` for Cancel, Close, Escape and a close without an answer |
 *
 * A navigation, `ref.close()` and `CckDialog.closeAll()` close a dialog without an answer.
 *
 * @remarks A press on the backdrop does nothing. Escape answers as Cancel, and only when the dialog is the top layer.
 * The dialog reads its config (`messageDialog` key) and its theme where it is rendered. That is the `injector` of the
 * call, else the injector of its `viewContainerRef`, else the injector of this service.
 *
 * On the server, a call opens nothing and the ref is already closed without an answer.
 *
 * @example
 * private readonly dialogs = inject(CckMessageDialog);
 *
 * this.dialogs
 *   .confirm({ title: 'Delete project?', description: project.name, confirmText: 'Delete' })
 *   .afterClosed()
 *   .subscribe((confirmed) => confirmed && this.api.remove(project));
 */
@Injectable({ providedIn: 'root' })
export class CckMessageDialog {
  private readonly injector = inject(Injector);

  /**
   * Opens a dialog with a message and one button.
   *
   * @param options - The title, the message and the other options.
   * @returns The ref. `afterClosed()` emits `undefined` once the dialog has closed.
   * @example
   * this.dialogs.alert({ title: 'Saved', description: 'Your changes are stored.', confirmText: 'Got it' });
   */
  alert(options: CckAlertDialogOptions): CckDialogRef<unknown, void> {
    return this._open('alert', { options });
  }

  /**
   * Opens a dialog with a question, a Cancel button and a Confirm button.
   *
   * @param options - The title, the question and the other options.
   * @returns The ref. `afterClosed()` emits `true` for Confirm, and `false` for every other close.
   * @example
   * this.dialogs.confirm({ title: 'Delete project?', description: project.name }).afterClosed().subscribe(console.log);
   */
  confirm(options: CckConfirmDialogOptions): CckDialogRef<unknown, boolean> {
    return this._open('confirm', { options });
  }

  /**
   * Opens a dialog with one field, a Cancel button and a Confirm button.
   *
   * @typeParam F - The field; the type of the answer follows its `type`, `multiple` and `options`.
   * @param options - The title, the field and the other options.
   * @returns The ref. `afterClosed()` emits the value of the field, or `undefined` when the dialog was canceled.
   * For a Select, Autocomplete or radio field, `null` means that the user chose nothing.
   *
   * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
   * `multiple` the text is one item of the list.
   * @example
   * this.dialogs
   *   .prompt({ title: 'Rename', field: { type: 'input', label: 'Name', defaultValue: file.name, required: true } })
   *   .afterClosed()
   *   .subscribe((name) => name !== undefined && this.rename(name));
   */
  prompt<F extends MessageDialogField<unknown>>(
    options: CckPromptDialogOptions<F>,
  ): CckDialogRef<unknown, MessageDialogFieldValue<F>> {
    return this._open('prompt', { options, field: options.field });
  }

  /** Opens one dialog; the template forms call it with their own content. @internal */
  _open<R>(type: MessageDialogType, input: OpenMessageDialogInput): CckDialogRef<unknown, R> {
    const { options, field, content, live } = input;
    const outer = options.injector ?? options.viewContainerRef?.injector ?? this.injector;
    let backdrop = false;
    const data: MessageDialogViewData = { type, options, field, content, live };
    const config: CckDialogConfig<MessageDialogViewData> = {
      id: options.id,
      viewContainerRef: options.viewContainerRef,
      injector: outer,
      direction: options.direction,
      autoFocus: options.autoFocus,
      restoreFocus: options.restoreFocus,
      closeOnNavigation: options.closeOnNavigation,
      role: type === 'prompt' ? 'dialog' : 'alertdialog',
      data,
      // A press on the backdrop never closes.
      closePredicate: () => !backdrop,
    };
    // The Dialog service nearest to the call reads the Dialog config (`dialog` key) and owns the open list.
    const ref = outer
      .get(CckDialog)
      ._open(CckMessageDialogView, config, getMessageDialogAnswer(type, 'unanswered') as R | undefined);
    ref.backdropClick().subscribe(() => {
      backdrop = true;
      queueMicrotask(() => {
        backdrop = false;
      });
    });
    return ref;
  }
}
