'use client';

import type { ReactElement } from 'react';
import type { MessageDialogField } from '@cocokits/machines/message-dialog';
import { PromptControl } from './message-dialog-field';
import { MessageDialogForm } from './message-dialog-form';
import type { AlertDialogProps, ConfirmDialogProps, PromptDialogProps } from './message-dialog.types';

/**
 * An Alert in a template: a message and one button. It renders nothing while `open` is `false`, and its dialog opens
 * over the page when `open` turns `true`. `onClose` is called once per open period with nothing.
 *
 * It has the role `alertdialog`, named by its title and described by its description, and the focus starts on the
 * confirm button. A press on the backdrop does nothing; Escape closes it.
 *
 * @example
 * <AlertDialog open={open} onOpenChange={setOpen} title="Session expired" description="Sign in again to continue." />
 * @cckPart alertDialog
 * @param props - The Alert props.
 * @returns The dialog.
 */
export function AlertDialog(props: AlertDialogProps): ReactElement {
  return <MessageDialogForm type="alert" {...props} />;
}

/**
 * A Confirm in a template: a question with Cancel and Confirm. `onClose` is called once per open period with `true`
 * for Confirm and `false` for Cancel, the close button, Escape and a close without an answer.
 *
 * It has the role `alertdialog`, and the focus starts on Cancel, the least destructive action.
 *
 * @example
 * <ConfirmDialog open={open} onOpenChange={setOpen} onClose={setSure} title="Delete project?" description="This cannot be undone." />
 * @cckPart confirmDialog
 * @param props - The Confirm props.
 * @returns The dialog.
 */
export function ConfirmDialog(props: ConfirmDialogProps): ReactElement {
  return <MessageDialogForm type="confirm" {...props} />;
}

/**
 * A Prompt in a template: one field with Cancel and Confirm. `onClose` is called once per open period with the value of
 * the field, or `undefined` when the user cancelled. The dialog closes only with a value that passed `required` and
 * `validate`.
 *
 * @example
 * <PromptDialog open={open} onOpenChange={setOpen} onClose={setName} title="Rename" field={{ type: 'input', label: 'Name', required: true }} />
 * @cckPart promptDialog
 * @param props - The Prompt props.
 * @returns The dialog.
 */
export function PromptDialog<F extends MessageDialogField<unknown>>(props: PromptDialogProps<F>): ReactElement {
  return <MessageDialogForm type="prompt" control={PromptControl} {...(props as PromptDialogProps)} />;
}
