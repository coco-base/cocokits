import {
  Directive,
  InjectionToken,
  afterEveryRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import type { DisabledReason, ValidationError, WithOptionalFieldTree } from '@angular/forms/signals';
import type { FormParticipationBinding } from '@cocokits/angular-core';
import { CckFormField } from '@cocokits/angular/form-field';
import type {
  FormFieldControlContext,
  FormFieldControlProps,
  FormFieldControlRootProps,
  FormFieldControlState,
} from '@cocokits/machines/form-field';
import { isSignalFormsControl, watchBoundControl } from './bound-control';
import { watchLostFocus } from './lost-focus';

/**
 * What a form control needs from its machine: the facts on its root, and the report for the field.
 * @internal
 */
export interface FormControlParts {
  readonly root: Partial<
    Pick<
      FormFieldControlRootProps,
      | 'hidden'
      | 'data-disabled'
      | 'data-readonly'
      | 'data-required'
      | 'data-invalid'
      | 'data-pending'
      | 'data-touched'
      | 'data-dirty'
      | 'data-submitted'
      | 'data-focused'
    >
  > & { readonly class: string };
  readonly control: FormFieldControlState;
}

/**
 * Marks the content of a group of controls (the Checkbox group). A control inside it is a part of the group, so it
 * does not register with the enclosing FormField: the group is the control of the field.
 * @internal
 */
export const CCK_CONTROL_GROUP = new InjectionToken<true>('CCK_CONTROL_GROUP');

/**
 * Marks the content of a zone of a FormField (Leading, Trailing, Prefix, Suffix). A control inside it still reads the
 * field's state, but it does not register with the field: the Label, the ids and the description stay with the
 * field's own control.
 * @internal
 */
export const CCK_FIELD_ZONE = new InjectionToken<true>('CCK_FIELD_ZONE');

/** The facts every form control tracks and gives its machine: everything but the id and the model. */
export type FormControlFacts = Omit<FormFieldControlProps, 'id' | 'filled'>;

/**
 * The part of a form control that does not depend on its model: the Signal Forms state inputs, the touched,
 * dirty, submitted and focused facts, the report to the enclosing FormField, and the tracking of a bound forms
 * library. `CckTextControlBase` (text) and `CckCheckControlBase` (checkbox, switch) extend it and add their
 * model, change output, participation, machine call and element.
 *
 * Not for direct use or extension outside CocoKits: it is exported only because the controls are separate
 * entry points and cannot share a relative file. Its members are the members of every control, so changing
 * one weighs as the same change on all of them.
 * @internal
 */
@Directive({
  host: {
    ngNoCva: '',
    '[class]': 'parts().root.class',
    '[attr.hidden]': 'parts().root.hidden ? "" : null',
    '[attr.data-disabled]': 'parts().root["data-disabled"]',
    '[attr.data-readonly]': 'parts().root["data-readonly"]',
    '[attr.data-required]': 'parts().root["data-required"]',
    '[attr.data-invalid]': 'parts().root["data-invalid"]',
    '[attr.data-pending]': 'parts().root["data-pending"]',
    '[attr.data-touched]': 'parts().root["data-touched"]',
    '[attr.data-dirty]': 'parts().root["data-dirty"]',
    '[attr.data-submitted]': 'parts().root["data-submitted"]',
    '[attr.data-focused]': 'parts().root["data-focused"]',
    '[attr.invalid]': 'null',
    '[attr.pending]': 'null',
    '[attr.touched]': 'null',
    '[attr.dirty]': 'null',
    '[attr.submitted]': 'null',
    '[attr.errors]': 'null',
    '[attr.disabledreasons]': 'null',
    '(focusin)': 'lostFocus.focusIn($event)',
    '(focusout)': 'lostFocus.focusOut()',
  },
})
export abstract class CckFormControlBase {
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  /** Validators of the directives and the reset events of the bound control; run after every render. */
  private readonly watchControl = watchBoundControl(() => {
    this.clearState();
    // The reset may come from an effect of the app, which must not follow the signals of the control.
    untracked(() => {
      this.showValueAgain();
    });
  });
  protected readonly field = inject(CCK_CONTROL_GROUP, { skipSelf: true, optional: true })
    ? null
    : inject(CckFormField, { optional: true });
  private readonly control = inject(CCK_FIELD_ZONE, { optional: true })
    ? undefined
    : this.field?._register(() => this.controlElement());

  /**
   * Emits when the user leaves the control. Signal Forms listens to it to mark the field as touched.
   * @cckGroup forms
   * @cckSemantic none
   * @cckParity Part of the `FormUiControl` contract.
   */
  readonly touch = output();

  /**
   * The ids of the elements that describe the control. They become the `aria-describedby` of the control. When not set, the control has no description of its own.
   * @remarks Inside a form field, the field adds the id of its hint and error text after your ids.
   * @cckSemantic *.ariaDescribedBy
   */
  readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  /**
   * The `name` of the control in `FormData`. When not set, the name is the path of the bound forms control, or empty without a forms library.
   * @remarks Signal Forms writes its field name into this input.
   * @cckSemantic none
   * @cckParity Declared as an input.
   * @defaultValue ''
   */
  readonly name = input('');

  /**
   * Whether the user cannot use the control. A disabling `fieldset` or a disabled form field also disables it.
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Whether the control is read-only. The user can focus it but cannot change it.
   * @cckSemantic *.readOnly
   * @defaultValue false
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Whether the field needs a value. A control with a native `required` check turns that check on.
   * @defaultValue false
   */
  readonly required = input(false, { transform: booleanAttribute });

  /**
   * Whether the value is not valid. The control sets `aria-invalid` only after the user has left it or has tried to submit the form.
   * @defaultValue false
   */
  readonly invalid = input(false, { transform: booleanAttribute });

  /**
   * Whether a check of the value is still running. Signal Forms sets this member while an asynchronous validator runs.
   * @cckGroup forms
   * @defaultValue false
   */
  readonly pending = input(false, { transform: booleanAttribute });

  /**
   * Whether the control is hidden with the native `hidden` attribute. Signal Forms sets this member. To hide a field yourself, render it with `@if`.
   * @cckGroup forms
   * @cckSemantic none
   * @cckParity Declared as an input.
   * @defaultValue false
   */
  readonly hidden = input(false, { transform: booleanAttribute });

  /**
   * Whether the user has left the control. Signal Forms sets this member. When not set, the control becomes touched after the first blur.
   * @remarks Set it back to `false` when you reset the form from code: a typed text that is not in the value then goes.
   * @cckGroup forms
   */
  readonly touched = input(false, { transform: booleanAttribute });

  /**
   * Whether the user has changed the control. Signal Forms sets this member. When not set, the control becomes dirty after the first change.
   * @cckGroup forms
   */
  readonly dirty = input(false, { transform: booleanAttribute });

  /**
   * Whether the user tried to submit the form that holds the control. When not set, a `submit` event of the form sets it and a form reset clears it.
   * @remarks A value you give always wins, `false` too.
   */
  readonly submitted = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /**
   * The validation errors of the value. Signal Forms sets this member. The control shows nothing from it; a field error part shows them.
   * @cckGroup forms
   * @cckSemantic none
   * @cckParity Part of the `FormUiControl` contract.
   * @defaultValue []
   */
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  /**
   * The reasons why the control is disabled. Signal Forms sets this member. The control shows nothing from it.
   * @cckGroup forms
   * @cckSemantic none
   * @cckParity Part of the `FormUiControl` contract.
   * @defaultValue []
   */
  readonly disabledReasons = input<readonly WithOptionalFieldTree<DisabledReason>[]>([]);

  /** Whether the focus is in the control. It stays set while the control is disabled and the browser keeps the focus. */
  protected readonly focused = signal(false);
  protected readonly touchedState = linkedSignal(() => this.touched());
  protected readonly dirtyState = linkedSignal(() => this.dirty());
  protected readonly submittedState = linkedSignal(() => this.participation.submitted());
  private readonly submittedFact = computed(() => this.submitted() ?? this.submittedState());

  /** The facts the control gives its machine; a subclass adds its id and its model to them. */
  protected readonly facts = computed<FormControlFacts>(() => ({
    ariaDescribedBy: this.ariaDescribedBy(),
    name: this.name(),
    controlPath: this.controlPath(),
    disabled: this.disabled() || this.participation.fieldsetDisabled(),
    readOnly: this.readonly(),
    required: this.required(),
    invalid: this.invalid(),
    pending: this.pending(),
    touched: this.touchedState(),
    dirty: this.dirtyState(),
    submitted: this.submittedFact(),
    // A disabled control shows no focus, also before the browser takes it.
    focused: this.focused() && !this.isDisabled(),
    hidden: this.hidden(),
  }));

  /** The input wrapper of the enclosing FormField, when this is its control; overlays line up with it. */
  protected readonly fieldAnchor = computed(() => this.control?.anchor() ?? null);

  /** What the enclosing FormField gives the control; none outside a field. */
  protected readonly fieldContext = computed<FormFieldControlContext | undefined>(() => {
    const field = this.field;
    return field
      ? {
          ids: this.control?.primary ? field._ids() : undefined,
          state: field._fieldInput(),
          hasLabel: field._hasLabel(),
        }
      : undefined;
  });

  /** Whether the control is disabled: by itself, by a `fieldset` or by its field. */
  private readonly isDisabled = computed(
    () => this.disabled() || this.participation.fieldsetDisabled() || this.fieldContext()?.state?.disabled === true,
  );

  /** Sends the blur that Firefox and WebKit do not report, for a control that was disabled. */
  protected readonly lostFocus = watchLostFocus((element) => this.isDisabled() || element.matches(':disabled'));

  /** The result of the subclass's machine call, from its state and `fieldContext()`. */
  protected abstract readonly parts: Signal<FormControlParts>;

  /** The native participation of the control (`injectFormParticipation`), created by the subclass. */
  protected abstract readonly participation: FormParticipationBinding;

  constructor() {
    this.control?.report(computed(() => this.parts().control));
    afterEveryRender({
      read: () => {
        this.watchControl();
      },
    });
    this.watchTouchedReset();
  }

  /**
   * Moves the focus to the control. Signal Forms calls it to focus the first invalid field.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().focus();
   * @cckSemantic none
   * @cckParity Part of the `FormUiControl` contract.
   */
  focus(options?: FocusOptions): void {
    this.controlElement()?.focus(options);
  }

  /**
   * Clears the touched, dirty and submitted state that the control keeps itself. Signal Forms calls it when the field resets.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().reset();
   * @cckSemantic none
   * @cckParity Part of the `FormUiControl` contract.
   */
  reset(): void {
    this.clearState();
    this.showValueAgain();
  }

  /** The native element that takes focus and that the FormField focuses; it may not exist yet. */
  protected abstract controlElement(): HTMLElement | null | undefined;

  /** Writes the model the control had at mount back and emits it with the reason `'form-reset'`. */
  protected abstract restoreMount(event: Event): void;

  /**
   * Called by `reset`, on a reset while a forms library is bound, and when `touched` goes back to `false`. A control that
   * can show something else than its value, such as a half-typed date, shows the value again. It changes no value and reports nothing.
   */
  protected showValueAgain(): void {
    // Most controls always show their value.
  }

  /** Whether the user is in the control. A reset through `touched` then leaves what the user types. */
  protected readonly isVisited: () => boolean = () => this.focused();

  /**
   * The app resets its form from code: `touched` goes from `true` back to `false`. What the user typed may not be in
   * the value, so the value may not change then, and the control shows it again. Signal Forms also takes `touched` back
   * from a control that it disables, makes read-only or hides, and that is no reset. An app or a reactive form does not.
   */
  private watchTouchedReset(): void {
    let before = false;
    effect(() => {
      const now = this.touched();
      untracked(() => {
        const isReset = before && !now;
        before = now;
        if (!isReset || this.isVisited()) return;
        const isLocked = this.disabled() || this.readonly() || this.hidden();
        if (!isLocked || !isSignalFormsControl(this.ngControl)) this.showValueAgain();
      });
    });
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.touchedState.set(true);
    this.touch.emit();
  }

  /**
   * After an uncanceled reset of the owner form. A bound forms library owns the value and resets its
   * control itself; the control only has to show it (the participation writes the model to the DOM next).
   */
  protected onNativeReset(event: Event): void {
    this.clearSubmitted();
    if (this.ngControl) {
      this.showValueAgain();
      return;
    }
    this.touchedState.set(false);
    this.dirtyState.set(false);
    this.restoreMount(event);
  }

  /** The path of the bound forms control, or `null` when there is none or a segment has no name. */
  private controlPath(): readonly (string | number)[] | null {
    const path = this.ngControl?.path;
    const named = path?.every((segment) => typeof segment === 'string' || typeof segment === 'number');
    return named && path ? path : null;
  }

  /** A blur and a reset can come in one turn, before a bound control's state reaches the inputs: clear the own state. */
  private clearState(): void {
    this.touchedState.set(false);
    this.dirtyState.set(false);
    this.clearSubmitted();
  }

  protected clearSubmitted(): void {
    this.submittedState.set(false);
    this.participation.clearSubmitted();
  }
}
