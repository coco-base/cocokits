import { inject } from '@angular/core';
import { NG_VALIDATORS, NgControl } from '@angular/forms';

/**
 * Puts the validators of the directives on the element (`required`, `email`, `minlength`, ...) on the bound
 * control, and validates again when one of them changes (`[required]="flag"`). A control with `ngNoCva` takes the
 * custom-control path of `@angular/forms`, which never calls `setUpValidators`, so `<cck-select ngModel required>`
 * stayed valid while empty. A control with a `ControlValueAccessor` gets both from Angular itself.
 *
 * Call it in an injection context, once per control. It returns the function that binds: call that one again after
 * the bound control changed; a validator is added once, and a change callback is registered once.
 * It copies `setUpValidators` of `@angular/forms` (`registerOnValidatorChange` of each validator directive).
 * @internal
 */
export function injectDirectiveValidators(): () => void {
  const ngControl = inject(NgControl, { self: true, optional: true });
  const directives = inject(NG_VALIDATORS, { self: true, optional: true }) ?? [];
  let registered = false;
  return () => {
    const control = ngControl?.control;
    const validator = ngControl?.validator;
    if (!control || !validator) return;
    if (!registered) {
      registered = true;
      for (const directive of directives) {
        // A validator function has no change callback; a directive may have one.
        if (typeof directive === 'function') continue;
        directive.registerOnValidatorChange?.(() => {
          ngControl.control?.updateValueAndValidity();
        });
      }
    }
    if (control.hasValidator(validator)) return;
    control.addValidators(validator);
    control.updateValueAndValidity();
  };
}
