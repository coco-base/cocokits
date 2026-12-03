import type { NgControl } from '@angular/forms';

/**
 * Puts the validators of the directives on the element (`required`, `email`, `minlength`, ...) on the bound
 * control. A control with `ngNoCva` takes the custom-control path of `@angular/forms`, which never calls
 * `setUpValidators`, so `<cck-select ngModel required>` stayed valid while empty. A control with a
 * `ControlValueAccessor` gets them from Angular itself (Angular Material's controls rely on that, with
 * Angular's `RequiredValidator`). It is safe to call again: a validator is added once.
 * @internal
 */
export function addDirectiveValidators(ngControl: NgControl | null): void {
  const control = ngControl?.control;
  const validator = ngControl?.validator;
  if (!control || !validator || control.hasValidator(validator)) return;
  control.addValidators(validator);
  control.updateValueAndValidity();
}
