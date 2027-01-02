import type { FormFieldContextValue } from './form-field-context';

/**
 * Whether a control is disabled or read-only by its own props or by its FormField. It does not count a `fieldset`.
 *
 * @param disabled - Whether the control is disabled.
 * @param readOnly - Whether the control is read-only.
 * @param field - The FormField of the control, or `null`.
 * @returns `true` when one of them locks the control.
 */
export function isLocked(
  disabled: boolean | undefined,
  readOnly: boolean | undefined,
  field: FormFieldContextValue | null,
): boolean {
  return [disabled, readOnly, field?.own.disabled, field?.own.readOnly].some(Boolean);
}
