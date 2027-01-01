/**
 * Which of the three dialogs it is.
 *
 * @cckValue alert - A message and one button.
 * @cckValue confirm - A question with Cancel and Confirm.
 * @cckValue prompt - One field with Cancel and Confirm.
 */
export type MessageDialogType = 'alert' | 'confirm' | 'prompt';

/** One choice of a `select`, `radio`, `checkbox-group` or `autocomplete` field. */
export interface MessageDialogOption<T = string> {
  /** The value the dialog answers with when this option is chosen. */
  readonly value: T;
  /** The visible text. */
  readonly label: string;
  /** Whether the option cannot be chosen. @defaultValue false */
  readonly disabled?: boolean;
}

/**
 * Checks the value of a field. Returns the error text, or `null` or `undefined` when the value is fine, at once or as
 * a Promise.
 */
export type MessageDialogValidate<V> = (value: V) => string | null | undefined | Promise<string | null | undefined>;

interface FieldBase<V> {
  /** The visible name of the control. */
  readonly label: string;
  /** The start value. */
  readonly defaultValue?: V;
  /** Whether an empty value is refused. @defaultValue false */
  readonly required?: boolean;
  /** Checks the value before the dialog closes. */
  readonly validate?: MessageDialogValidate<V>;
}

/**
 * The type of an `input` field.
 *
 * @cckValue text - Plain text.
 * @cckValue email - An email address.
 * @cckValue password - A hidden text.
 * @cckValue url - A web address.
 * @cckValue tel - A phone number.
 * @cckValue search - A search text.
 */
export type MessageDialogInputType = 'text' | 'email' | 'password' | 'url' | 'tel' | 'search';

/**
 * The one field of a Prompt dialog. Its `type` picks the control, its own configuration and the result type.
 *
 * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
 * `multiple` the text is one item of the list.
 */
export type MessageDialogField<T = string> =
  | (FieldBase<string> & {
      readonly type: 'input';
      readonly inputType?: MessageDialogInputType;
      readonly placeholder?: string;
    })
  | (FieldBase<string> & { readonly type: 'textarea'; readonly placeholder?: string; readonly rows?: number })
  | (FieldBase<T | null> & {
      readonly type: 'select';
      readonly options: readonly MessageDialogOption<T>[];
      readonly multiple?: false;
      readonly placeholder?: string;
    })
  | (FieldBase<readonly T[]> & {
      readonly type: 'select';
      readonly options: readonly MessageDialogOption<T>[];
      readonly multiple: true;
      readonly placeholder?: string;
    })
  | (FieldBase<T | string | null> & {
      readonly type: 'autocomplete';
      readonly options: readonly MessageDialogOption<T>[];
      readonly multiple?: false;
      readonly placeholder?: string;
    })
  | (FieldBase<readonly (T | string)[]> & {
      readonly type: 'autocomplete';
      readonly options: readonly MessageDialogOption<T>[];
      readonly multiple: true;
      readonly placeholder?: string;
    })
  | (FieldBase<T | null> & { readonly type: 'radio'; readonly options: readonly MessageDialogOption<T>[] })
  | (FieldBase<boolean> & { readonly type: 'checkbox' })
  | (FieldBase<readonly T[]> & {
      readonly type: 'checkbox-group';
      readonly options: readonly MessageDialogOption<T>[];
    });

type OptionValue<F> = F extends { readonly options: readonly MessageDialogOption<infer T>[] } ? T : never;

/** What one choice of the field `F` can be: the value of an option, and in an Autocomplete also a typed text. */
type ChoiceValue<F> = F extends { readonly type: 'autocomplete' } ? OptionValue<F> | string : OptionValue<F>;

/**
 * The value a confirmed Prompt gives for the field `F`, read from its `type`, `multiple` and `options`. For a Select,
 * Autocomplete or radio field, `null` means that the user chose nothing.
 *
 * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
 * `multiple` the text is one item of the list.
 */
export type MessageDialogFieldValue<F> = F extends { readonly type: 'input' | 'textarea' }
  ? string
  : F extends { readonly type: 'checkbox' }
    ? boolean
    : F extends { readonly type: 'checkbox-group' }
      ? readonly OptionValue<F>[]
      : F extends { readonly type: 'select' | 'autocomplete'; readonly multiple: true }
        ? readonly ChoiceValue<F>[]
        : F extends { readonly type: 'select' | 'autocomplete' | 'radio' }
          ? ChoiceValue<F> | null
          : never;

/** The texts of the dialogs; the config key `labels`. */
export interface MessageDialogLabels {
  /** The confirm button. */
  readonly confirm: string;
  /** The cancel button. */
  readonly cancel: string;
  /** The `aria-label` of the close button. */
  readonly close: string;
  /** The error of an empty required field. */
  readonly required: string;
}

/** The plain-data fields of a call. `description` is required on Alert and Confirm; only Prompt has `field`. */
export interface MessageDialogOptions {
  /** The title; it names the dialog. */
  readonly title: string;
  /** The message; it describes the dialog. */
  readonly description?: string;
  /** The text of the confirm button. */
  readonly confirmText?: string;
  /** The text of the cancel button (Confirm and Prompt). */
  readonly cancelText?: string;
  /** The registered name of an icon shown in the header. */
  readonly icon?: string;
  /** Whether the header has a close button. */
  readonly closable?: boolean;
}

/**
 * How a dialog ended: the `confirm` press, a `cancel` (Cancel, the close button or Escape), or `unanswered`, a close
 * without an answer.
 */
export type MessageDialogOutcome = 'confirm' | 'cancel' | 'unanswered';

/** The value a field holds while the Prompt is open, whatever its `type`. */
export type MessageDialogFieldState = string | boolean | null | readonly unknown[];

/** The result of {@link validateField}: the error text, `null` when the value is fine, or a Promise of that. */
export type MessageDialogValidation = string | null | Promise<string | null | undefined>;

/** Inputs of `getMessageDialogProps`. */
export interface MessageDialogState {
  /** Which dialog it is. */
  readonly type: MessageDialogType;
  /** The id of the Prompt's field form; the confirm button of a Prompt points to it. */
  readonly fieldId?: string | undefined;
  /** Whether a `validate` Promise is running. @defaultValue false */
  readonly pending?: boolean | undefined;
}

/** Props of the root. */
export interface MessageDialogRootProps {
  readonly class: string;
  readonly 'data-type': MessageDialogType;
}

/** Props of the icon. */
export interface MessageDialogIconProps {
  readonly class: string;
  readonly 'aria-hidden': 'true';
}

/** Props of the field form. */
export interface MessageDialogFieldProps {
  readonly class: string;
  readonly id: string | undefined;
  readonly noValidate: true;
}

/** Props of the cancel button. */
export interface MessageDialogCancelProps {
  readonly class: string;
  readonly type: 'button';
}

/** Props of the confirm button. */
export interface MessageDialogConfirmProps {
  readonly class: string;
  readonly type: 'button' | 'submit';
  readonly form: string | undefined;
  readonly 'data-pending': '' | undefined;
  readonly 'aria-busy': 'true' | undefined;
  readonly 'aria-disabled': 'true' | undefined;
}

/** The props of every part. */
export interface MessageDialogParts {
  readonly root: MessageDialogRootProps;
  readonly icon: MessageDialogIconProps;
  readonly field: MessageDialogFieldProps;
  readonly cancel: MessageDialogCancelProps;
  readonly confirm: MessageDialogConfirmProps;
}
