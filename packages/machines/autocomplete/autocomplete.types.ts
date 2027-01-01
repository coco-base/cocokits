import type { ComponentLabels } from '@cocokits/shared';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { FormFieldControlProps, FormFieldControlState, FormHiddenInputProps } from '../form-field';
import type {
  SelectDecorativeProps,
  SelectItem,
  SelectGroupItem,
  SelectListEvent,
  SelectListState,
  SelectOptionGroupLabelProps,
  SelectOptionGroupProps,
  SelectOptionProps,
  SelectPartProps,
  SelectValidationMessageProps,
} from '../select';

/** The side of the input (or field box) the list sits on. `left` and `right` are physical. */
export type AutocompleteSide = OverlaySide;

/** How the list lines up along the anchor's edge. */
export type AutocompleteAlign = OverlayAlign;

/**
 * Why the open state changed.
 *
 * @cckValue input - The user pressed the input, typed or pressed an arrow key.
 * @cckValue select - The user chose an option.
 * @cckValue escape - The user pressed Escape or Alt+ArrowUp.
 * @cckValue outside-press - The user pressed outside the list.
 * @cckValue blur - The focus left the input, or the user pressed Enter with no option highlighted.
 * @cckValue disabled - The control became disabled or read-only, or had nothing to show.
 */
export type AutocompleteOpenReason = 'input' | 'select' | 'escape' | 'outside-press' | 'blur' | 'disabled';

/**
 * Why the value changed.
 *
 * @cckValue option - The user chose or toggled an option.
 * @cckValue input - The user typed: the text is the value, or names an option, or was emptied.
 * @cckValue clear - The user pressed the clear part.
 */
export type AutocompleteValueReason = 'option' | 'input' | 'clear';

/** The built-in texts of the Autocomplete. */
export interface AutocompleteLabels extends ComponentLabels {
  /** The accessible name of the clear part. */
  readonly clear: string;
}

/**
 * Tells whether an option is disabled, from its value and label. The result holds only `disabled`: a key that
 * would be ignored is not offered.
 */
export type AutocompleteOptionConfig<T = string> = (option: { readonly value: T; readonly label: string }) => {
  readonly disabled?: boolean | undefined;
};

/**
 * Inputs of `getAutocompleteProps` and `transitionAutocomplete`: the list slice of the Select, the control facts
 * of every form-field control and the facts of the text box. Build it with `createAutocompleteState`.
 */
export interface AutocompleteState<T = string>
  extends SelectListState<T>, Omit<FormFieldControlProps, 'id' | 'filled'> {
  /** The open model. */
  readonly open: boolean;
  /**
   * Whether the list is in the document: `open`, or closed with an exit animation still running.
   * @defaultValue the value of `open`
   */
  readonly mounted?: boolean | undefined;
  /** The text of the input. */
  readonly inputValue: string;
  /**
   * The text typed since the list opened; it drives the filter. `''` after a press or an arrow key opened the list. A
   * close keeps it, so the options stay as they are while the list goes away.
   * @defaultValue ''
   */
  readonly query?: string | undefined;
  /**
   * The value must be one of the options: typing does not change the value, and closing with a typed text that names
   * no option makes a single value `null`. That text stays. With `false` a typed text is a value too. @defaultValue false
   */
  readonly requireSelection?: boolean | undefined;
  /**
   * The typed texts among the values. They stand for themselves: the functions of the author never get them. The
   * adapter keeps the list a transition returns.
   * @internal
   * @defaultValue undefined: no text was typed yet
   */
  readonly typed?: readonly string[] | undefined;
  /**
   * A close (Escape, Tab, blur, outside press) leaves the text of the input as it is, whatever `multiple` and
   * `requireSelection` say. Set only by a Chip list that hosts the Autocomplete, whose text is a tag in progress.
   * @internal
   * @defaultValue undefined: a close sets the text by the shipped rule
   */
  readonly keepTextOnClose?: boolean | undefined;
  /** The first enabled visible option is highlighted after the list opens and after each text change. @defaultValue false */
  readonly autoHighlight?: boolean | undefined;
  /** Turns a value into the string the hidden form inputs submit. @defaultValue String */
  readonly itemToStringValue?: ((value: T) => string) | undefined;
  /** The content holds an `empty` part: it is shown, not hidden, while no option is visible. @defaultValue false */
  readonly hasEmpty?: boolean | undefined;
  /** The id (or ids) of the element that labels the input and the list; for example the Form field label. */
  readonly labelledBy?: string | undefined;
  /** The author's `aria-label` of the input. */
  readonly ariaLabel?: string | undefined;
  /** The `aria-labelledby` the author gives the list; without it the list takes `labelledBy`. */
  readonly listLabelledBy?: string | undefined;
  /** The `aria-label` the author gives the list; without any, the list takes the input's `aria-label`. */
  readonly listAriaLabel?: string | undefined;
  /** The resolved side, from the adapter's placement state. @defaultValue 'bottom' */
  readonly side?: AutocompleteSide | undefined;
  /** The resolved alignment, from the adapter's placement state. @defaultValue 'start' */
  readonly align?: AutocompleteAlign | undefined;
  /** The texts, merged by the adapter's config. @defaultValue DEFAULT_AUTOCOMPLETE_LABELS */
  readonly labels?: AutocompleteLabels | undefined;
  /**
   * A form submit was blocked by the constraint validation of the hidden inputs (required and empty). It counts as
   * invalid and submitted, and the input is described by the validation message element. The adapter clears it on
   * the next value change and on a form reset. @defaultValue false
   */
  readonly blockedSubmit?: boolean | undefined;
}

/** Where the highlight starts when an arrow key opens the list. */
export type AutocompleteInitialHighlight = 'selected-or-first' | 'selected-or-last' | 'none';

/** The events the handlers send. */
export type AutocompleteEvent =
  | SelectListEvent
  /** The user typed: the new text. */
  | { readonly type: 'INPUT.CHANGE'; readonly value: string; readonly event: Event }
  /** The user pressed the input. */
  | { readonly type: 'INPUT.PRESS'; readonly event: Event }
  /** An arrow key opened the list. */
  | { readonly type: 'INPUT.OPEN'; readonly initial: AutocompleteInitialHighlight; readonly event: Event }
  /** A key moved the highlight while the list is open. */
  | { readonly type: 'LIST.MOVE'; readonly key: string; readonly event: Event }
  /** Enter chose the highlighted option. */
  | { readonly type: 'LIST.CHOOSE'; readonly event: Event }
  /** The list closes without a choice. Enter with no highlight has the reason `blur`: it does what leaving does. */
  | {
      readonly type: 'LIST.DISMISS';
      readonly reason: 'escape' | 'outside-press' | 'blur' | 'disabled';
      readonly event: Event | null;
    }
  /** The user pressed the clear part. */
  | { readonly type: 'CLEAR.CLICK'; readonly event: Event };

/** What the adapter does after an event. A missing key means nothing to do. */
export interface AutocompleteTransition<T = string> {
  /** The open change to report (reason as given). */
  readonly open?: { readonly open: boolean; readonly reason: AutocompleteOpenReason };
  /** The new highlighted key; `null` clears it. */
  readonly highlight?: string | null;
  /** Scroll the highlighted option into view at the nearest edge. */
  readonly reveal?: boolean;
  /**
   * The new value: a `T`, a list with `multiple`, or `null` when emptied. A typed text is a string. Only set when it
   * differs.
   */
  readonly value?: T | string | readonly (T | string)[] | null;
  /** Why the value changes; present with `value`. */
  readonly valueReason?: AutocompleteValueReason;
  /** The new text of the input; the adapter reports a text change only when it differs from the current one. */
  readonly inputValue?: string;
  /** The new query. */
  readonly query?: string;
  /**
   * The typed texts among the values, for `typed` of the state.
   * @internal
   */
  readonly typed?: readonly string[];
  /** Move DOM focus to the input (the clear part). */
  readonly focus?: 'input';
}

/** The ids of the parts that link to each other. */
export interface AutocompleteIds {
  /** The input id (the control id inside a Form field). */
  readonly input: string;
  /** The list id. */
  readonly content: string;
  /** The id of the visually hidden element that holds the browser's validation message of a blocked submit. */
  readonly validationMessage: string;
}

/** Props shared by every part. */
export type AutocompletePartProps = SelectPartProps;

/** Props of the decorative parts. */
export type AutocompleteDecorativeProps = SelectDecorativeProps;

/** Props of the input, a native `input` with the combobox role. Absent keys are `undefined`. */
export interface AutocompleteInputProps extends AutocompletePartProps {
  /** The input id. */
  readonly id?: string | undefined;
  /** The text of the input. */
  readonly value: string;
  /** Always `'combobox'`. */
  readonly role: 'combobox';
  /** Always `'list'`. */
  readonly 'aria-autocomplete': 'list';
  /** Always `'listbox'`. */
  readonly 'aria-haspopup': 'listbox';
  /** `'true'` while the list is open and shows something. */
  readonly 'aria-expanded': 'true' | 'false';
  /** The list id, only while the list is mounted. */
  readonly 'aria-controls'?: string | undefined;
  /** The highlighted option's id, only while one is highlighted and shown. */
  readonly 'aria-activedescendant'?: string | undefined;
  /** The label ids. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The author's label. */
  readonly 'aria-label'?: string | undefined;
  /** `'true'` while required. */
  readonly 'aria-required'?: 'true' | undefined;
  /** `'true'` only while invalid and (touched or submitted). */
  readonly 'aria-invalid'?: 'true' | undefined;
  /** The author's ids first, then the field's hint ids, then its error ids. */
  readonly 'aria-describedby'?: string | undefined;
  /** Always `'off'`: the list is the suggestion. */
  readonly autocomplete: 'off';
  /** Native `disabled`. */
  readonly disabled?: true | undefined;
  /** Native `readonly`. */
  readonly readOnly?: true | undefined;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** Present with `multiple`. */
  readonly 'data-multiple'?: '' | undefined;
  /** Present while disabled (by the input or its field). */
  readonly 'data-disabled'?: '' | undefined;
  /** Present while read-only. */
  readonly 'data-readonly'?: '' | undefined;
  /** Present while required. */
  readonly 'data-required'?: '' | undefined;
  /** Present while invalid (raw, before the touched gate). */
  readonly 'data-invalid'?: '' | undefined;
  /** Sends `INPUT.CHANGE` with the new text. */
  readonly onInput: (event: Event) => void;
  /** Sends `INPUT.PRESS`. */
  readonly onClick: (event: Event) => void;
  /** Sends the event of a handled key. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
  /** Sends `LIST.DISMISS` with reason `blur` while open, unless the window lost focus or focus moves into the list. */
  readonly onBlur: (event: FocusEvent) => void;
}

/** Props of the clear part, a native `button`. Absent keys are `undefined`. */
export interface AutocompleteClearProps extends AutocompletePartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** Not a tab stop: a single value is cleared by emptying the text. Always `-1`. */
  readonly tabIndex: -1;
  /** The accessible name, from the labels. */
  readonly 'aria-label': string;
  /** Native `hidden` while there is no value and no text. */
  readonly hidden?: true | undefined;
  /** Native `disabled`. */
  readonly disabled?: true | undefined;
  /** Present while the input is disabled or read only. */
  readonly 'data-disabled'?: '' | undefined;
  /** Prevents the default, so the press keeps DOM focus where it is. */
  readonly onMouseDown: (event: Event) => void;
  /** Sends `CLEAR.CLICK` unless disabled or vetoed. */
  readonly onClick: (event: Event) => void;
}

/** Props of the list. Absent keys are `undefined`. */
export interface AutocompleteContentProps extends AutocompletePartProps {
  /** The list id. */
  readonly id: string;
  /** Always `'listbox'`. */
  readonly role: 'listbox';
  /** `'true'` with `multiple`. */
  readonly 'aria-multiselectable'?: 'true' | undefined;
  /** The label ids. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The label text. */
  readonly 'aria-label'?: string | undefined;
  /** Native `hidden` while the list is mounted with no visible option and no `empty` part. */
  readonly hidden?: true | undefined;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** Present with `multiple`. */
  readonly 'data-multiple'?: '' | undefined;
  /** Present while no option is visible. */
  readonly 'data-empty'?: '' | undefined;
  /** The resolved side. */
  readonly 'data-side': AutocompleteSide;
  /** The resolved alignment. */
  readonly 'data-align': AutocompleteAlign;
  /** Prevents the default, so a press in the list keeps DOM focus in the input. */
  readonly onMouseDown: (event: Event) => void;
}

/** Props of the empty part. */
export interface AutocompleteEmptyProps extends AutocompletePartProps {
  /** Always `'status'`. */
  readonly role: 'status';
}

/** Props of the description of one option. */
export interface AutocompleteOptionDescriptionProps extends AutocompletePartProps {
  /** The id the option's `aria-describedby` points at. */
  readonly id: string;
}

/** What the hidden native inputs of the Autocomplete need; the adapter renders one per value. */
export type AutocompleteFormInputProps = FormHiddenInputProps;

/** What `getAutocompleteProps` returns. The root renders no element, so it has no props. */
export interface AutocompleteParts<T = string> {
  /** The input props. */
  readonly input: AutocompleteInputProps;
  /** The clear part props. */
  readonly clear: AutocompleteClearProps;
  /** The list props. */
  readonly content: AutocompleteContentProps;
  /** The decorative separator props. */
  readonly separator: AutocompleteDecorativeProps;
  /** The decorative option indicator props. */
  readonly optionIndicator: AutocompleteDecorativeProps;
  /** The option content props. */
  readonly optionContent: AutocompletePartProps;
  /** The decorative leading part of an option. */
  readonly optionLeading: AutocompleteDecorativeProps;
  /** The empty part props. */
  readonly empty: AutocompleteEmptyProps;
  /** The description props of one option; render it only for an option with `hasDescription`. */
  readonly optionDescription: (item: SelectItem<T>) => AutocompleteOptionDescriptionProps;
  /** The props of one option. */
  readonly option: (item: SelectItem<T>) => SelectOptionProps;
  /** The props of one option group. */
  readonly optionGroup: (group: SelectGroupItem) => SelectOptionGroupProps;
  /** The props of the label of one option group. */
  readonly optionGroupLabel: (group: SelectGroupItem) => SelectOptionGroupLabelProps;
  /** What the hidden native inputs carry. */
  readonly formInput: AutocompleteFormInputProps;
  /** The validation message element props; render the element only while `blockedSubmit` holds. */
  readonly validationMessage: SelectValidationMessageProps;
  /** What the Autocomplete reports to its Form field: the effective id and facts, `filled` = has a value or text. */
  readonly control: FormFieldControlState;
}

/** One handled key of the keymap. */
export interface AutocompleteKeyBinding {
  /** `KeyboardEvent.key` values. */
  readonly keys: readonly string[];
  /** Whether the list is closed or open. */
  readonly when: 'closed' | 'open';
  /** `'yes'`: Alt must be held; `'no'`: it must not. */
  readonly alt: 'yes' | 'no';
  /** What the key does. */
  readonly intent:
    'open-selected-or-first' | 'open-selected-or-last' | 'open-none' | 'step' | 'choose' | 'close' | 'tab';
  /** The `key` text of the matching row of the meta keyboard table. */
  readonly row: string;
}
