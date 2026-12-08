import { Injectable, Injector, inject, type TemplateRef } from '@angular/core';
import { CckDialog, type CckDialogConfig, type CckDialogRef } from '@cocokits/angular/dialog';
import type {
  MessageDialogField,
  MessageDialogFieldValue,
  MessageDialogOptions,
  MessageDialogType,
} from '@cocokits/machines/message-dialog';
import type {
  CckAlertDialogOptions,
  CckConfirmDialogOptions,
  CckPromptDialogOptions,
  MessageDialogViewData,
} from './message-dialog-types';
import { CckMessageDialogView } from './message-dialog-view';

/** One opened message dialog: its ref, and a close that gives no answer. @internal */
export interface OpenedMessageDialog<R> {
  readonly ref: CckDialogRef<unknown, R>;
  /** Closes the dialog the way a navigation does: `undefined` for every dialog. */
  closeUnanswered(): void;
}

/** What `_open` takes: the message fields, the members of `CckDialogConfig` a call needs, the field and the content. @internal */
export interface OpenMessageDialogInput {
  readonly options: MessageDialogOptions &
    Pick<
      CckDialogConfig,
      'id' | 'viewContainerRef' | 'injector' | 'direction' | 'autoFocus' | 'restoreFocus' | 'closeOnNavigation'
    >;
  readonly field?: MessageDialogField<unknown> | undefined;
  readonly content?: TemplateRef<unknown> | undefined;
}

/**
 * Opens an Alert, a Confirm or a Prompt dialog from code, on the shipped Dialog. Each method is one `CckDialog.open`
 * call and returns the `CckDialogRef`, so the answer comes from `afterClosed()`.
 *
 * | Dialog | `afterClosed()` emits |
 * |---|---|
 * | Alert | `undefined` |
 * | Confirm | `true` for Confirm, `false` for Cancel, Close and Escape |
 * | Prompt | the value of the field for Confirm, `undefined` for Cancel, Close and Escape |
 *
 * A dialog that closes without an answer (a navigation, `CckDialog.closeAll()`) gives `undefined` in every case.
 *
 * @remarks A press on the backdrop does nothing. Escape answers as Cancel, and only when the dialog is the top layer.
 * The dialog reads its config (`messageDialog` key) and its theme where it is rendered. That is the `injector` of the
 * call, else the injector of its `viewContainerRef`, else the injector of this service.
 *
 * On the server, a call opens nothing and the ref is already closed.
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
    const opened: OpenedMessageDialog<void> = this._open('alert', { options });
    return opened.ref;
  }

  /**
   * Opens a dialog with a question, a Cancel button and a Confirm button.
   *
   * @param options - The title, the question and the other options.
   * @returns The ref. `afterClosed()` emits `true`, `false`, or `undefined` for a close without an answer.
   * @example
   * this.dialogs.confirm({ title: 'Delete project?', description: project.name }).afterClosed().subscribe(console.log);
   */
  confirm(options: CckConfirmDialogOptions): CckDialogRef<unknown, boolean> {
    return this._open<boolean>('confirm', { options }).ref;
  }

  /**
   * Opens a dialog with one field, a Cancel button and a Confirm button.
   *
   * @typeParam F - The field; the type of the answer follows its `type`, `multiple` and `options`.
   * @param options - The title, the field and the other options.
   * @returns The ref. `afterClosed()` emits the value of the field, or `undefined` when the dialog was cancelled.
   * @example
   * this.dialogs
   *   .prompt({ title: 'Rename', field: { type: 'input', label: 'Name', defaultValue: file.name, required: true } })
   *   .afterClosed()
   *   .subscribe((name) => name !== undefined && this.rename(name));
   */
  prompt<F extends MessageDialogField<unknown>>(
    options: CckPromptDialogOptions<F>,
  ): CckDialogRef<unknown, MessageDialogFieldValue<F>> {
    return this._open<MessageDialogFieldValue<F>>('prompt', { options, field: options.field }).ref;
  }

  /** Opens one dialog; the template forms call it with their own content. @internal */
  _open<R>(type: MessageDialogType, input: OpenMessageDialogInput): OpenedMessageDialog<R> {
    const { options, field, content } = input;
    const outer = options.injector ?? options.viewContainerRef?.injector ?? this.injector;
    let backdrop = false;
    let unanswered = false;
    const data: MessageDialogViewData = { type, options, field, content };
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
      // A press on the backdrop never answers. A Confirm answers `false` to every close that has no value.
      closePredicate: (result) => {
        if (backdrop) return false;
        if (type === 'confirm' && result === undefined && !unanswered) {
          ref.close(false as R);
          return false;
        }
        return true;
      },
    };
    // The Dialog service nearest to the call reads the Dialog config (`dialog` key) and owns the open list.
    const ref = outer.get(CckDialog).open<CckMessageDialogView, MessageDialogViewData, R>(CckMessageDialogView, config);
    ref.backdropClick().subscribe(() => {
      backdrop = true;
      queueMicrotask(() => {
        backdrop = false;
      });
    });
    return {
      ref,
      closeUnanswered: () => {
        unanswered = true;
        ref.close();
      },
    };
  }
}
