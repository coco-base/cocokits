import type { MessageDialogField, MessageDialogOptions } from '@cocokits/machines/message-dialog';
import type { PromptDialogOptions } from './message-dialog.types';

/** The options the view reads: the plain data of the three calls, with the Dialog members. */
export type MessageDialogViewOptions = MessageDialogOptions &
  Pick<PromptDialogOptions, 'autoFocus' | 'restoreFocus' | 'closeOnNavigation' | 'cancelText'> & {
    readonly field?: MessageDialogField<unknown> | undefined;
  };
