import {
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import {
  checkNameWhenAttached,
  injectComponentConfig,
  injectFormParticipation,
  injectLocale,
  themeAttrs,
} from '@cocokits/angular-core';
import { CckFormControlBase, handleHiddenInputInvalid, hiddenInputEntries } from '@cocokits/angular/form-control';
import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import {
  applyNumberFieldKeyAction,
  commitNumberFieldText,
  formatNumberFieldValue,
  getNumberFieldKeyAction,
  getNumberFieldProps,
  numberFieldAnatomy,
  numberFieldLabels,
  stepNumberFieldValue,
  toNumberFieldFormValue,
  type NumberFieldChangeReason,
  type NumberFieldDirection,
  type NumberFieldLabels,
  type NumberFieldRules,
  type NumberFieldSteps,
} from '@cocokits/machines/number-field';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import { hasAccessibleName, visuallyHiddenStyleText } from '@cocokits/utils';
import { CCK_NUMBER_FIELD_CONFIG } from './number-field-config';

export type { NumberFieldChangeReason } from '@cocokits/machines/number-field';

/**
 * The `value`, the `reason` and the `event` of a change. The `valueChangeDetails` output sends them.
 */
export type NumberFieldChangeDetails = ReasonValueChangeEvent<number | null, NumberFieldChangeReason>;

/**
 * A control for typing a number. The input shows the number in the format of the locale, and optional increase and decrease buttons step it.
 * Inside a `cck-form-field` it is the control of the field.
 *
 * @remarks It is the group around its parts: `cckNumberFieldInput`, `cckNumberFieldIncrement` and `cckNumberFieldDecrement`. The value is `number | null`. It changes when the user commits: the input loses focus, Enter, or a step. It never changes at each key.
 *
 * The order of the parts in the template is the layout. A committed number is rounded to what the format shows and kept between `min` and `max`. Text that is no number keeps the value and shows its text again, and letters are not accepted while typing.
 *
 * Arrow Up and Arrow Down step by `step`. Shift with them, Page Up and Page Down step by `largeStep`. Home and End set `min` and `max` when they are set.
 *
 * The value is a model: use `[(value)]` to read and change it, `[value]` to only set it, or no binding. It works with Signal Forms, and through `ngNoCva` with `formControlName` and `ngModel`.
 *
 * With a `name`, a hidden native input carries the number (`1234.5`, not the shown text), so `FormData`, `required`, `form` and reset work. The input itself has no `name`. Enter submits a form that has a submit button.
 *
 * @example
 * <cck-number-field [(value)]="quantity" [min]="1" [max]="10">
 *   <button cckNumberFieldDecrement></button>
 *   <input cckNumberFieldInput aria-label="Quantity" />
 *   <button cckNumberFieldIncrement></button>
 * </cck-number-field>
 * <!-- In the class: readonly quantity = signal(1); -->
 * @cckPart root
 * @cckSlot default - The parts: `cckNumberFieldInput` and, optionally, `cckNumberFieldIncrement` and `cckNumberFieldDecrement`, in the order you want them on the screen. When not set, the field renders no input.
 */
@Component({
  selector: 'cck-number-field',
  exportAs: 'cckNumberField',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.role]': 'parts().root.role',
    '[attr.data-filled]': 'parts().root["data-filled"]',
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '[attr.id]': 'null',
    '[attr.aria-describedby]': 'null',
    '[attr.value]': 'null',
    '[attr.min]': 'null',
    '[attr.max]': 'null',
    '[attr.step]': 'null',
    '[attr.largestep]': 'null',
    '[attr.locale]': 'null',
    '[attr.labels]': 'null',
    '[attr.formatoptions]': 'null',
  },
  template: `
    <ng-content />
    @for (entry of hiddenEntries(); track $index) {
      <input
        #hidden
        type="text"
        tabindex="-1"
        aria-hidden="true"
        autocomplete="off"
        [attr.style]="hiddenStyle"
        [attr.name]="parts().formInput.name"
        [attr.form]="form() ?? null"
        [attr.required]="parts().formInput.required ? '' : null"
        [attr.disabled]="parts().formInput.disabled ? '' : null"
        [attr.value]="entry"
        (invalid)="onInvalid($event)"
      />
    }
  `,
})
export class CckNumberField extends CckFormControlBase implements FormValueControl<number | null> {
  /**
   * The number, or `null` for an empty input.
   *
   * When not set, the value is `null`.
   * @remarks Changing the value from code never emits `valueChangeDetails`, and is not clamped. A value outside `min` and `max` makes the field invalid.
   * @example
   * <cck-number-field [(value)]="quantity" />
   * <!-- In the class: readonly quantity = signal<number | null>(2); -->
   * @cckSemantic number-field.value
   * @defaultValue null
   */
  readonly value = model<number | null>(null);

  /**
   * Emits after the user commits a number (the input loses focus, Enter), steps it, and after a form reset that changes the value. It sends the new `value`, the `reason` (`'input-blur'`, `'keyboard'`, `'increment-press'`, `'decrement-press'` or `'form-reset'`) and the `event`. A held button emits for every step.
   * @remarks It never emits when the parent or a forms library changes the value, and never while the user types. A field that you disable while the user types commits the text, and this emits right after the disable.
   * @example
   * <cck-number-field (valueChangeDetails)="onChange($event.value, $event.reason)" />
   * <!-- In the class: onChange(value: number | null, reason: NumberFieldChangeReason) { console.log(value, reason); } -->
   * @cckSemantic number-field.valueChange
   */
  readonly valueChangeDetails = output<NumberFieldChangeDetails>();

  /**
   * The smallest number. A commit and a step never go below it. When not set, there is no lower limit.
   * @remarks Give a limit the format can show, such as `1.5` with one fraction digit. A limit with more digits is stored as given and shown rounded.
   * @example
   * <cck-number-field [min]="0" />
   * @cckSemantic number-field.min
   */
  readonly min = input<number | undefined>(undefined);

  /**
   * The largest number. A commit and a step never go above it. When not set, there is no upper limit.
   * @remarks Give a limit the format can show, such as `1.5` with one fraction digit. A limit with more digits is stored as given and shown rounded.
   * @example
   * <cck-number-field [max]="10" />
   * @cckSemantic number-field.max
   */
  readonly max = input<number | undefined>(undefined);

  /**
   * How much an Arrow key or a button press adds or subtracts. With a percent format the value is a fraction, so use `0.01`.
   * @cckSemantic number-field.step
   * @defaultValue 1
   */
  readonly step = input(1);

  /**
   * How much Shift with an Arrow key, Page Up and Page Down add or subtract. When not set, it is ten times `step`.
   * @cckSemantic number-field.largeStep
   * @defaultValue `step` times ten
   */
  readonly largeStep = input<number | undefined>(undefined);

  /**
   * The `Intl.NumberFormat` options that decide how the number is shown and read: `style` (`'currency'`, `'percent'`, `'unit'`), `currency`, `unit`, the digits. When not set, the number shows in the plain format of the locale.
   * @remarks The Playground has no control for this object. See the currency, percent and unit stories.
   * @example
   * <cck-number-field [formatOptions]="{ style: 'currency', currency: 'EUR' }" />
   * @cckSemantic number-field.formatOptions
   */
  readonly formatOptions = input<NumberFormatOptions | undefined>(undefined);

  /**
   * The BCP 47 language tag the number is shown and read with, such as `de-DE`. When not set, the app-wide locale is used, then the `LOCALE_ID` of Angular.
   * @cckSemantic number-field.locale
   */
  readonly locale = input<string | undefined>(undefined);

  /**
   * The accessible names of the two buttons. A key you leave out takes the value of the config, then the English default.
   * @remarks The Playground has no control for this object. See the labels story.
   * @example
   * <cck-number-field [labels]="{ increment: 'Mehr', decrement: 'Weniger' }" />
   * @cckSemantic number-field.labels
   * @defaultValue the config, then 'Increase' and 'Decrease'
   */
  readonly labels = input<Partial<NumberFieldLabels> | undefined>(undefined);

  /**
   * The `name` that `FormData` sends, with the number as `1234.5`. When not set, the name is the path of the bound forms control, or empty without a forms library. Without a name, no hidden input is made.
   * @remarks The input never has a `name`.
   * @example
   * <form>
   *   <cck-number-field name="quantity" required>
   *     <input cckNumberFieldInput aria-label="Quantity" />
   *   </cck-number-field>
   *   <button type="submit">Send</button>
   * </form>
   * @cckSemantic number-field.name
   * @defaultValue ''
   */
  override readonly name = input('');

  /**
   * The `id` of the form that the field belongs to. Use it when the field is outside its form. When not set, the form around the field owns it.
   * @cckSemantic number-field.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * The `id` of the input. When not set, the input gets `<fieldId>-control` inside a form field, or no id outside one.
   * @remarks Inside a form field, the label of the field points at your id.
   * @cckSemantic number-field.id
   */
  readonly id = input<string | undefined>(undefined);

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(numberFieldAnatomy);

  protected readonly hiddenStyle = visuallyHiddenStyleText;
  /** The text the user is typing; `null` while the input shows the committed value. @internal */
  readonly _draft = signal<string | null>(null);
  /** The input part, once it exists. @internal */
  readonly _input = signal<HTMLInputElement | undefined>(undefined);

  private readonly hiddenRef = viewChild<ElementRef<HTMLInputElement>>('hidden');
  private readonly appLocale = injectLocale();
  private readonly config = injectComponentConfig(
    'numberField',
    CCK_NUMBER_FIELD_CONFIG,
    { labels: numberFieldLabels },
    () => ({
      labels: this.labels(),
    }),
  );
  private mountValue: number | null = null;

  /** The value as `number | null`: `ngModel` first writes `undefined` into the model. */
  private readonly current = computed(() => this.value() ?? null);

  private readonly rules = computed<NumberFieldRules & NumberFieldSteps>(() => ({
    min: this.min(),
    max: this.max(),
    formatOptions: this.formatOptions(),
    locale: this.locale() ?? this.appLocale(),
    step: this.step(),
    largeStep: this.largeStep(),
  }));

  /** Whether a submit was blocked because the field is required and empty. The next value change clears it. */
  private readonly blockedSubmit = linkedSignal<unknown, boolean>({ source: this.value, computation: () => false });

  protected readonly participation = injectFormParticipation({
    element: () => this._input(),
    getValue: () => this.parts().input.value,
    onReset: (event) => {
      this._draft.set(null);
      this.onNativeReset(event);
    },
  });

  /** The props of the four parts and the hidden input. @internal */
  readonly parts = computed(() => {
    const blocked = this.blockedSubmit();
    return getNumberFieldProps(
      {
        ...this.facts(),
        ...this.rules(),
        id: this.id(),
        value: this.current(),
        labels: this.config().labels,
        form: this.form(),
        ...(blocked ? { invalid: true, submitted: true } : {}),
      },
      this.fieldContext(),
    );
  });

  /** What the input shows: the typed text, else the formatted value. @internal */
  readonly _text = computed(() => this._draft() ?? this.parts().input.value);

  protected readonly hiddenEntries = computed(() => hiddenInputEntries(this.parts().formInput, false));

  constructor() {
    super();
    afterNextRender(() => {
      this.mountValue = this.current();
    });
    checkNameWhenAttached(
      () => this._input(),
      (input) => {
        this.warnWithoutName(input);
      },
    );
  }

  /**
   * Moves the focus to the input. Signal Forms calls it to focus the first invalid field.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().focus();
   * @cckSemantic number-field.focus
   */
  override focus(options?: FocusOptions): void {
    super.focus(options);
  }

  /**
   * Clears the touched, dirty and submitted state that the control keeps itself. It does not change the value. Signal Forms calls it when the field resets.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().reset();
   * @cckSemantic number-field.reset
   */
  override reset(): void {
    super.reset();
  }

  protected controlElement(): HTMLElement | undefined {
    return this._input();
  }

  protected restoreMount(event: Event): void {
    const value = this.mountValue;
    this.setHiddenValue(value);
    if (Object.is(this.current(), value)) return;
    this.value.set(value);
    this.valueChangeDetails.emit({ value, reason: 'form-reset', event });
  }

  /** The input part received an `input` event. @internal */
  _onType(text: string): void {
    this._draft.set(text);
  }

  /** The input part got focus. @internal */
  _onFocus(): void {
    this.focused.set(true);
  }

  /** The input part lost focus: commit, then the field is touched. @internal */
  _onInputBlur(event: Event): void {
    this._commit('input-blur', event);
    this.onBlur();
  }

  /** The rules of the field, for the typing filter of the input part. @internal */
  _rules(): NumberFieldRules {
    return this.rules();
  }

  /** Commits the typed text, if any. @internal */
  _commit(reason: NumberFieldChangeReason, event: Event): void {
    const text = this._draft();
    if (text === null) return;
    const result = commitNumberFieldText(text, this.current(), this.rules());
    this.show(result.text);
    if (result.changed) this.apply(result.value, reason, event);
  }

  /**
   * A key in the input. Arrow, Page, Home and End step or set a limit; Enter commits and keeps its default. A field
   * that cannot step leaves every key its default. @internal
   */
  _onKeyDown(event: KeyboardEvent): void {
    const action = getNumberFieldKeyAction(event, this.rules());
    if (action === null) return;
    if (action.type === 'commit') {
      this._commit('keyboard', event);
      return;
    }
    if (this.parts().stepLocked) return;
    event.preventDefault();
    this.runStep((base) => applyNumberFieldKeyAction(action, base, this.rules()), 'keyboard', event);
  }

  /**
   * One step of a button: commits the typed text, then adds or subtracts. @internal
   * @returns Whether the value moved; `false` also stops a held button.
   */
  _step(direction: NumberFieldDirection, event: Event): boolean {
    const reason = direction === 'increment' ? 'increment-press' : 'decrement-press';
    return this.runStep((base) => stepNumberFieldValue(base, direction, 'step', this.rules()), reason, event);
  }

  protected onInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => {
      this._input()?.focus();
    });
    this.blockedSubmit.set(true);
  }

  /** The typed text counts as committed first; the step starts from that number. */
  private runStep(
    compute: (base: number | null) => number | null,
    reason: NumberFieldChangeReason,
    event: Event,
  ): boolean {
    if (this.parts().stepLocked) return false;
    const before = this.current();
    const text = this._draft();
    const base = text === null ? before : commitNumberFieldText(text, before, this.rules()).value;
    const next = compute(base);
    this.show(formatNumberFieldValue(next, this.rules()));
    if (next === before) return false;
    this.apply(next, reason, event);
    return true;
  }

  /** Shows a text in the input at once and ends the typing, so the next render has nothing to fix. */
  private show(text: string): void {
    this._draft.set(null);
    const input = this._input();
    if (input) input.value = text;
  }

  private apply(value: number | null, reason: NumberFieldChangeReason, event: Event): void {
    this.value.set(value);
    this.dirtyState.set(true);
    this.setHiddenValue(value);
    this.valueChangeDetails.emit({ value, reason, event });
  }

  /** The hidden input holds the committed number before the key event ends, so an implicit submit reads it. */
  private setHiddenValue(value: number | null): void {
    this.hiddenRef()?.nativeElement.setAttribute('value', toNumberFieldFormValue(value));
  }

  private warnWithoutName(input: HTMLInputElement): void {
    if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
    if (hasAccessibleName(input)) return;
    const fix = this.field
      ? 'Add a <label cckLabel> with text to the FormField, or an aria-label or an aria-labelledby that points to an element with text.'
      : 'Add an aria-label or an aria-labelledby that points to an element with text.';
    console.warn(`CocoKits: a Number field${this.field ? ' in a FormField' : ''} has no accessible name. ${fix}`);
  }
}

/**
 * Finds the Number field above a part.
 *
 * @param part - The part's selector, for the error message.
 * @returns The Number field.
 * @internal
 */
export function injectCckNumberField(part: string): CckNumberField {
  const root = inject(CckNumberField, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a cck-number-field.`);
  return root;
}
