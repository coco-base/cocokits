import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import type {
  FormFieldControlProps,
  FormFieldControlState,
  FormFieldRootProps,
  FormHiddenInputProps,
} from '../form-field';

/**
 * Why the value changed.
 *
 * @cckValue input-blur - The user left the input and the typed text became the value.
 * @cckValue keyboard - The user pressed Enter, an arrow key, Page Up, Page Down, Home or End.
 * @cckValue increment-press - The user pressed or held the increase button.
 * @cckValue decrement-press - The user pressed or held the decrease button.
 * @cckValue form-reset - The form was reset.
 */
export type NumberFieldChangeReason = 'input-blur' | 'keyboard' | 'increment-press' | 'decrement-press' | 'form-reset';

/** The built-in texts of the Number field. */
export interface NumberFieldLabels {
  /** The accessible name of the increase button. @defaultValue 'Increase' */
  readonly increment: string;
  /** The accessible name of the decrease button. @defaultValue 'Decrease' */
  readonly decrement: string;
}

/** The config of the Number field: the key `numberField` of the app-wide config. */
export interface NumberFieldConfig {
  /** The built-in texts; a key left out keeps its default. */
  readonly labels?: Partial<NumberFieldLabels> | undefined;
}

/** `inputmode` values the Number field sets. */
export type NumberFieldInputMode = 'numeric' | 'decimal' | 'text';

/** The way a number is written and limited: what every commit and step function reads. */
export interface NumberFieldRules {
  /** The smallest number. Give a limit the format can show. */
  readonly min?: number | undefined;
  /** The largest number. Give a limit the format can show. */
  readonly max?: number | undefined;
  /** The `Intl` options of the shown text. */
  readonly formatOptions?: NumberFormatOptions | undefined;
  /** A BCP 47 tag, already resolved by the adapter. */
  readonly locale: string;
}

/** The step sizes. */
export interface NumberFieldSteps {
  /** The size of an Arrow key or a button press. @defaultValue 1 */
  readonly step?: number | undefined;
  /** The size of Shift+Arrow, Page Up and Page Down. @defaultValue `step` times ten */
  readonly largeStep?: number | undefined;
}

/** What a commit gives back. */
export interface NumberFieldCommit {
  /** The value after the commit. */
  readonly value: number | null;
  /** The text the input shows after the commit. */
  readonly text: string;
  /** Whether the value differs from the one before: a change is emitted only then. */
  readonly changed: boolean;
}

/** A step direction. */
export type NumberFieldDirection = 'increment' | 'decrement';

/** What a key does in the input. */
export type NumberFieldKeyAction =
  | { readonly type: 'step'; readonly direction: NumberFieldDirection; readonly size: 'step' | 'largeStep' }
  | { readonly type: 'limit'; readonly limit: 'min' | 'max' }
  | { readonly type: 'commit' };

/** The keydown facts the key map reads; a DOM `KeyboardEvent` fits. */
export interface NumberFieldKeyEvent {
  /** The key value, for example `'ArrowUp'`. */
  readonly key: string;
  /** Shift is held. */
  readonly shiftKey: boolean;
  /** Ctrl is held. */
  readonly ctrlKey: boolean;
  /** Alt is held. */
  readonly altKey: boolean;
  /** Meta is held. */
  readonly metaKey: boolean;
  /** An IME composition is running. */
  readonly isComposing?: boolean | undefined;
  /** The legacy key code; `229` marks a key of a composition in some browsers. */
  readonly keyCode?: number | undefined;
}

/** One row of the key map. */
export interface NumberFieldKeyRow {
  /** The row of the meta keyboard table this row is. */
  readonly metaKey: string;
  /** The `key` values of the row. */
  readonly keys: readonly string[];
  /** Whether Shift must be held (`true`), must not be held (`false`) or does not matter (`undefined`). */
  readonly shift?: boolean | undefined;
  /** What the row does; `limit` rows apply only while that limit is set. */
  readonly action: (key: string) => NumberFieldKeyAction;
}

/** The facts of the edit about to happen to the input text. */
export interface NumberFieldEdit {
  /** The `inputType` of the `beforeinput` event, for example `'insertText'`. */
  readonly inputType: string;
  /** An IME composition is running. */
  readonly isComposing?: boolean | undefined;
  /** The text the input would hold after the edit. */
  readonly nextText: string;
}

/**
 * Inputs of `getNumberFieldProps`: the shared control props (see {@link FormFieldControlProps}), the value and the
 * rules. A missing fact is `false`.
 */
export interface NumberFieldProps extends Omit<FormFieldControlProps, 'filled'>, NumberFieldRules, NumberFieldSteps {
  /** The value; `null` is empty. */
  readonly value: number | null;
  /** The labels, merged with the config by the adapter; a key left out takes its default. */
  readonly labels?: Partial<NumberFieldLabels> | undefined;
  /** The `form` attribute: the id of the form the field belongs to. */
  readonly form?: string | undefined;
  /** The author's `inputmode`; it wins over the rule. */
  readonly inputMode?: string | undefined;
  /** The author disabled the increase button. */
  readonly incrementDisabled?: boolean | undefined;
  /** The author disabled the decrease button. */
  readonly decrementDisabled?: boolean | undefined;
}

/** Props of the root part: the class, the group role and the ten facts of the FormField root, with native `hidden`. */
export interface NumberFieldRootProps extends Omit<FormFieldRootProps, 'class'> {
  /** The `cck-number-field` block class. */
  readonly class: string;
  /** Always `'group'`. */
  readonly role: 'group';
}

/** Props of the input part. Absent keys are `undefined`. */
export interface NumberFieldInputProps {
  /** The `cck-number-field__input` class. */
  readonly class: string;
  /** Always `'text'`. */
  readonly type: 'text';
  /** Always `'spinbutton'`. */
  readonly role: 'spinbutton';
  /** The author's id, or the control id inside a field. */
  readonly id?: string | undefined;
  /** The text of the value in the locale's format; empty for `null`. The adapter shows the typed text while typing. */
  readonly value: string;
  /** Always `'off'`. */
  readonly autocomplete: 'off';
  /** Always `'off'`. */
  readonly autocorrect: 'off';
  /** Always `'false'`. */
  readonly spellcheck: 'false';
  /** The author's `inputmode`, else the rule. */
  readonly inputmode: string;
  /** The `form` attribute, so the visible input has the owner form of the hidden one. */
  readonly form?: string | undefined;
  /** Native `disabled`. */
  readonly disabled?: true | undefined;
  /** Native `readonly`. */
  readonly readonly?: true | undefined;
  /** The value; absent for `null`. */
  readonly 'aria-valuenow'?: number | undefined;
  /** The `min`; absent when not set. */
  readonly 'aria-valuemin'?: number | undefined;
  /** The `max`; absent when not set. */
  readonly 'aria-valuemax'?: number | undefined;
  /** The formatted text of the value; absent for `null`. */
  readonly 'aria-valuetext'?: string | undefined;
  /** `'true'` while required. */
  readonly 'aria-required'?: 'true' | undefined;
  /** `'true'` only while invalid and (touched or submitted). */
  readonly 'aria-invalid'?: 'true' | undefined;
  /** The author's ids first, then the hint ids, then the error ids. */
  readonly 'aria-describedby'?: string | undefined;
}

/** Props of a stepper part. Absent keys are `undefined`. */
export interface NumberFieldStepperProps {
  /** The `cck-number-field__increment` or `cck-number-field__decrement` class. */
  readonly class: string;
  /** Always `'button'`. */
  readonly type: 'button';
  /** Always `-1`: the input is the only tab stop. */
  readonly tabindex: -1;
  /** The accessible name, from the labels. */
  readonly 'aria-label': string;
  /** Native `disabled` while the stepper cannot step. */
  readonly disabled?: true | undefined;
  /** Present while the stepper cannot step. */
  readonly 'data-disabled'?: '' | undefined;
}

/** What `getNumberFieldProps` returns. */
export interface NumberFieldParts {
  /** The root props. */
  readonly root: NumberFieldRootProps;
  /** The input props. */
  readonly input: NumberFieldInputProps;
  /** The increase button props. */
  readonly increment: NumberFieldStepperProps;
  /** The decrease button props. */
  readonly decrement: NumberFieldStepperProps;
  /** What the hidden native input carries: `name`, `disabled`, `required` and one string, the value or `''`. */
  readonly formInput: FormHiddenInputProps;
  /** Whether the field cannot step at all: it is disabled or read-only. */
  readonly stepLocked: boolean;
  /** What the field reports to its FormField: the effective id and facts, with `filled` = the value is not `null`. */
  readonly control: FormFieldControlState;
}
