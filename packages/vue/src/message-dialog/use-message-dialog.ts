import { useMessageDialogContext } from './message-dialog.context';
import type { MessageDialogApi, MessageDialogOpener } from './message-dialog.types';

/**
 * Opens one dialog by its type, in an optional scope: a component the dialog of that call renders inside. It is what
 * `useMessageDialog()` calls, and the theme layer calls it with a scope to give one call its theme options. Call it in
 * `setup`.
 *
 * @internal
 * @returns The opener; it keeps its identity.
 * @throws When there is no `MessageDialogProvider` above the calling component.
 */
export function useMessageDialogOpener(): MessageDialogOpener {
  return useMessageDialogContext().opener;
}

/**
 * The functions that open a message dialog from code: `alert`, `confirm` and `prompt`. Each returns a Promise that
 * resolves when the user has answered and the dialog has closed. It needs a `MessageDialogProvider` above the
 * component, and the returned object keeps its identity. Call it in `setup`.
 *
 * | Dialog | Confirm | Cancel, Close, Escape | Closed without an answer |
 * |---|---|---|---|
 * | `alert` | nothing | nothing | nothing |
 * | `confirm` | `true` | `false` | `false` |
 * | `prompt` | the value | `undefined` | `undefined` |
 *
 * @example
 * const dialogs = useMessageDialog();
 * const role = await dialogs.prompt({ title: 'Change role', field: { type: 'select', label: 'Role', options: roles } });
 * @returns The three functions.
 * @throws When there is no `MessageDialogProvider` above the calling component.
 */
export function useMessageDialog(): MessageDialogApi {
  return useMessageDialogContext().api;
}
