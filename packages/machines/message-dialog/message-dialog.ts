import { dataAttr } from '@cocokits/utils';
import { messageDialogAnatomy } from './message-dialog.anatomy';
import type {
  MessageDialogField,
  MessageDialogFieldState,
  MessageDialogLabels,
  MessageDialogParts,
  MessageDialogOutcome,
  MessageDialogState,
  MessageDialogType,
  MessageDialogValidate,
  MessageDialogValidation,
} from './message-dialog.types';

/** The default texts of the dialogs. */
export const messageDialogLabels: MessageDialogLabels = {
  confirm: 'OK',
  cancel: 'Cancel',
  close: 'Close',
  required: 'This field is required.',
};

/**
 * Computes the props of every message dialog part. Pure: no DOM, same result on the server and the client.
 *
 * @param state - The type of the dialog, the id of the field form and whether a `validate` Promise runs.
 * @returns The props of the root, icon, field, cancel and confirm parts.
 */
export function getMessageDialogProps(state: MessageDialogState): MessageDialogParts {
  const { classes } = messageDialogAnatomy;
  const prompt = state.type === 'prompt';
  const pending = state.pending === true;
  return {
    root: { class: classes.root, 'data-type': state.type },
    icon: { class: classes.icon, 'aria-hidden': 'true' },
    field: { class: classes.field, id: state.fieldId, noValidate: true },
    cancel: { class: classes.cancel, type: 'button' },
    confirm: {
      class: classes.confirm,
      type: prompt ? 'submit' : 'button',
      form: prompt ? state.fieldId : undefined,
      'data-pending': dataAttr(pending),
      'aria-busy': pending ? 'true' : undefined,
      'aria-disabled': pending ? 'true' : undefined,
    },
  };
}

/**
 * The answer of a dialog: nothing for an Alert, `true` or `false` for a Confirm, and for a Prompt the field value on
 * the confirm press, else `undefined`.
 *
 * @param type - The type of the dialog.
 * @param outcome - How the dialog ended.
 * @param value - The value the field of a Prompt holds; read only on its confirm press.
 * @returns The answer.
 */
export function getMessageDialogAnswer<T = never>(
  type: MessageDialogType,
  outcome: MessageDialogOutcome,
  value?: T,
): T | boolean | undefined {
  if (type === 'confirm') return outcome === 'confirm';
  return type === 'prompt' && outcome === 'confirm' ? value : undefined;
}

function isMultiple(field: MessageDialogField<unknown>): boolean {
  return (field.type === 'select' || field.type === 'autocomplete') && field.multiple === true;
}

/**
 * The value a field holds when the Prompt opens: its `defaultValue`, else `''`, `false`, `[]` or `null` by type.
 *
 * @param field - The field of the Prompt.
 * @returns The start value.
 */
export function getInitialFieldValue(field: MessageDialogField<unknown>): MessageDialogFieldState {
  if (field.defaultValue !== undefined) return field.defaultValue as MessageDialogFieldState;
  if (field.type === 'input' || field.type === 'textarea') return '';
  if (field.type === 'checkbox') return false;
  if (field.type === 'checkbox-group' || isMultiple(field)) return [];
  return null;
}

/**
 * Whether a value counts as empty for `required`: `''`, `false`, `null` or an empty list.
 *
 * @param field - The field of the Prompt.
 * @param value - The value the field holds.
 * @returns `true` when the value is empty.
 */
export function isFieldEmpty(field: MessageDialogField<unknown>, value: MessageDialogFieldState): boolean {
  if (Array.isArray(value)) return value.length === 0;
  if (field.type === 'checkbox') return value === false;
  return value === '' || value === null;
}

/**
 * Runs rows 1 to 4 of the confirm table: `required` first (then `validate` is not called), then `validate`.
 *
 * @param field - The field of the Prompt.
 * @param value - The value the field holds.
 * @param required - The error text of an empty required field. @defaultValue the default `labels.required`
 * @returns The error text, `null` when the value passes, or the Promise of `validate` when it returned one.
 */
export function validateField(
  field: MessageDialogField<unknown>,
  value: MessageDialogFieldState,
  required: string = messageDialogLabels.required,
): MessageDialogValidation {
  if (field.required === true && isFieldEmpty(field, value)) return required;
  const validate = field.validate as MessageDialogValidate<MessageDialogFieldState> | undefined;
  const verdict = validate?.(value);
  if (verdict instanceof Promise) return verdict;
  return verdict === undefined || verdict === '' ? null : verdict;
}
