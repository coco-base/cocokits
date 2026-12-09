import { inject, type InjectionKey } from 'vue';
import type { MessageDialogApi, MessageDialogOpener } from './message-dialog.types';

/** What a MessageDialogProvider gives the code below it. */
export interface MessageDialogContextValue {
  /** Opens one dialog by type, in an optional scope. */
  readonly opener: MessageDialogOpener;
  /** The three functions of `useMessageDialog()`; one object for the whole provider. */
  readonly api: MessageDialogApi;
}

/** Injection key of the message dialog context. Not exported from any entry point. */
export const MESSAGE_DIALOG_KEY: InjectionKey<MessageDialogContextValue> = Symbol('cck-message-dialog');

/**
 * The context of the nearest MessageDialogProvider.
 *
 * @internal
 * @returns The context.
 * @throws When there is no MessageDialogProvider above the caller.
 */
export function useMessageDialogContext(): MessageDialogContextValue {
  const context = inject(MESSAGE_DIALOG_KEY, undefined);
  if (!context) throw new Error('CocoKits: useMessageDialog needs a MessageDialogProvider above it.');
  return context;
}
