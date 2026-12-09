import { effect, inject, untracked, type ModelSignal, type Signal } from '@angular/core';
import { FormField, requiredError, transformedValue } from '@angular/forms/signals';

/**
 * Makes a list control report a missing value to its Signal Forms field. `required()` of Signal Forms accepts an
 * empty list, so a control whose value is a list (the File upload) reports the error itself: while `required()` is
 * true and the list is empty, the field has one error of kind `required`; otherwise none. Outside a Signal Forms
 * field nothing is reported: `ngModel` and reactive forms run the native `required` validator of the host, whose
 * `{ required: true }` error a second report would replace. It never writes a different value. Call it once per
 * control, in an injection context.
 *
 * The model is wrapped in `transformedValue`, whose parser may return an error. The parser drops its errors on every
 * change of the model and on a form reset, so one effect writes the current value through the wrapper again whenever
 * "required and empty" and "an error is reported" disagree.
 *
 * @param value - The `value` model of the control.
 * @param required - Whether the control is required (its `required` input).
 * @internal
 */
export function reportRequiredList<V extends readonly unknown[]>(
  value: ModelSignal<V>,
  required: Signal<boolean>,
): void {
  if (!inject(FormField, { self: true, optional: true })) return;
  // A forms library may write `null` or `undefined` into the model (a reset), so an empty list is any such value.
  const isEmpty = (list: V | null | undefined): boolean => (list ?? []).length === 0;
  const wrapped = transformedValue(value, {
    parse: (list: V) => (required() && isEmpty(list) ? { value: list, error: requiredError() } : { value: list }),
    format: (list: V) => list,
  });
  effect(() => {
    const missing = required() && isEmpty(value());
    const reported = wrapped.parseErrors().length > 0;
    if (missing !== reported)
      untracked(() => {
        wrapped.set(value());
      });
  });
}
