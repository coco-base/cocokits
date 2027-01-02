import { DestroyRef, inject } from '@angular/core';
import { AbstractControl, FormResetEvent, NG_VALIDATORS, NgControl } from '@angular/forms';
import type { Subscription } from 'rxjs';

/**
 * Whether the control is bound to a Signal Forms field. Its `NgControl` stands for the field and holds no
 * `AbstractControl`.
 *
 * @param ngControl - The `NgControl` on the element, or `null` without a forms library.
 * @returns Whether Signal Forms writes the state of the control.
 * @internal
 */
export function isSignalFormsControl(ngControl: NgControl | null): boolean {
  return ngControl !== null && !(ngControl.control instanceof AbstractControl);
}

/**
 * Follows the forms control a form control or group is bound to (`ngModel`, `[formControl]`, `formControlName`).
 * The control can change at runtime, so the returned function is run after every render; it does nothing while
 * `NgControl.control` is the same, and for a new control it:
 *
 * - puts the validators of the directives on the element (`required`, `email`, `minlength`, ...) on it, once. A
 *   control with `ngNoCva` takes the custom-control path of `@angular/forms`, which never calls `setUpValidators`,
 *   so `<cck-select ngModel required>` stayed valid while empty. A control with a `ControlValueAccessor` gets
 *   both from Angular itself;
 * - registers the change callback of each validator directive again, so `[required]="flag"` validates the
 *   current control again (Angular's `cleanUpValidators` replaced the callbacks with no-ops on a rebind);
 * - follows the `FormResetEvent` of the control (`FormControl.reset()`, `FormGroup.reset()`, `resetForm()`; they
 *   are no DOM events), stops following the old one, and calls `onReset`.
 *
 * Call it in an injection context, once per control. It copies `setUpValidators` of `@angular/forms`
 * (`registerOnValidatorChange` of each validator directive).
 *
 * @param onReset - Called when the bound control is reset.
 * @returns The function to run after every render.
 * @internal
 */
export function watchBoundControl(onReset: () => void): () => void {
  const ngControl = inject(NgControl, { self: true, optional: true });
  const directives = inject(NG_VALIDATORS, { self: true, optional: true }) ?? [];
  let watched: AbstractControl | undefined;
  let resetWatch: Subscription | undefined;
  inject(DestroyRef).onDestroy(() => {
    resetWatch?.unsubscribe();
  });
  return () => {
    const control = ngControl?.control;
    const next = control instanceof AbstractControl ? control : undefined;
    if (next === watched) return;
    watched = next;
    resetWatch?.unsubscribe();
    resetWatch = undefined;
    if (!next) return;
    for (const directive of directives) {
      // A validator function has no change callback; a directive may have one.
      if (typeof directive === 'function') continue;
      directive.registerOnValidatorChange?.(() => {
        ngControl?.control?.updateValueAndValidity();
      });
    }
    const validator = ngControl?.validator;
    if (validator && !next.hasValidator(validator)) {
      next.addValidators(validator);
      next.updateValueAndValidity();
    }
    resetWatch = next.events.subscribe((event) => {
      if (event instanceof FormResetEvent) onReset();
    });
  };
}
